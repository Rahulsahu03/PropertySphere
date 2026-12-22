from __future__ import annotations

import math
import os
from decimal import Decimal, ROUND_HALF_UP
from typing import List, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, status
from pydantic import BaseModel, Field, model_validator

INTERNAL_API_KEY = os.getenv("ANALYTICS_INTERNAL_API_KEY", "dev-internal-analytics-key")
EARTH_RADIUS_KM = 6371.0

app = FastAPI(
    title="PropertySphere Analytics & Geospatial Service",
    version="1.0.0",
    description="FastAPI service for Decimal-accurate property analytics and Haversine geospatial search.",
)


def verify_internal_key(x_internal_api_key: Optional[str] = Header(default=None)) -> None:
    if x_internal_api_key != INTERNAL_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing internal service API key.",
        )


def round_decimal(val: Decimal, places: str = "0.01") -> Decimal:
    return val.quantize(Decimal(places), rounding=ROUND_HALF_UP)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    lat1_rad, lon1_rad = math.radians(lat1), math.radians(lon1)
    lat2_rad, lon2_rad = math.radians(lat2), math.radians(lon2)
    dlat = lat2_rad - lat1_rad
    dlon = lon2_rad - lon1_rad
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return EARTH_RADIUS_KM * c


# --- Schemas ---


class PortfolioAnalyticsRequest(BaseModel):
    total_units: int = Field(ge=0)
    occupied_units: int = Field(ge=0)
    annual_rent_cents: int = Field(ge=0)
    property_value_cents: int = Field(ge=0)
    arrears_cents: int = Field(ge=0)
    maintenance_cost_cents: int = Field(ge=0)
    open_tickets: int = Field(ge=0, default=0)
    assumed_cap_rate_pct: Decimal = Field(default=Decimal("5.50"), gt=Decimal("0"), le=Decimal("25"))

    @model_validator(mode="after")
    def check_units(self) -> "PortfolioAnalyticsRequest":
        if self.occupied_units > self.total_units:
            raise ValueError("occupied_units cannot exceed total_units")
        return self


class PortfolioAnalyticsResponse(BaseModel):
    total_units: int
    occupied_units: int
    occupancy_rate_pct: str
    gross_rental_yield_pct: str
    net_operating_yield_pct: str
    arrears_ratio_pct: str
    arrears_cents: int
    maintenance_cost_cents: int
    open_tickets: int
    estimated_valuation_cents: int
    income_cap_valuation_cents: int
    valuation_disclaimer: str


class GeoCandidate(BaseModel):
    id: str
    title: str
    city: str
    state: str
    property_type: str
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    asking_rent_cents: int = Field(ge=0)
    bedrooms: int = Field(ge=0)
    bathrooms: float = Field(ge=0)
    area_sq_ft: int = Field(ge=0)
    image_url: Optional[str] = None


class GeoSearchRequest(BaseModel):
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    radius_km: float = Field(gt=0.0, le=20000.0, default=50.0)
    city: Optional[str] = None
    property_type: Optional[str] = None
    max_rent_cents: Optional[int] = Field(default=None, ge=0)
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=20, ge=1, le=100)
    candidates: List[GeoCandidate] = Field(default_factory=list)


class GeoSearchItem(GeoCandidate):
    distance_km: float


class AreaAnalytics(BaseModel):
    matching_count: int
    avg_rent_cents: int
    min_rent_cents: int
    max_rent_cents: int
    avg_distance_km: float


class GeoSearchResponse(BaseModel):
    items: List[GeoSearchItem]
    total: int
    page: int
    limit: int
    area_analytics: AreaAnalytics
    approximation_note: str


# --- Endpoints ---


@app.get("/health")
def health():
    return {"status": "ok", "service": "property-analytics"}


@app.get("/ready")
def ready():
    return {"status": "ready", "service": "property-analytics"}


@app.post(
    "/api/v1/analytics/portfolio",
    response_model=PortfolioAnalyticsResponse,
    dependencies=[Depends(verify_internal_key)],
)
def compute_portfolio_analytics(payload: PortfolioAnalyticsRequest):
    hundred = Decimal("100")

    if payload.total_units > 0:
        occ = round_decimal((Decimal(payload.occupied_units) / Decimal(payload.total_units)) * hundred)
    else:
        occ = Decimal("0.00")

    annual_rent = Decimal(payload.annual_rent_cents)
    prop_val = Decimal(payload.property_value_cents)
    maint = Decimal(payload.maintenance_cost_cents)
    arrears = Decimal(payload.arrears_cents)

    if prop_val > 0:
        gross_yield = round_decimal((annual_rent / prop_val) * hundred)
        net_yield = round_decimal(((annual_rent - maint) / prop_val) * hundred)
    else:
        gross_yield = Decimal("0.00")
        net_yield = Decimal("0.00")

    if annual_rent > 0:
        arrears_ratio = round_decimal((arrears / annual_rent) * hundred)
    else:
        arrears_ratio = Decimal("0.00")

    noi_cents = max(Decimal("0"), annual_rent - maint)
    cap_rate_decimal = payload.assumed_cap_rate_pct / hundred
    income_cap_val = int(round_decimal(noi_cents / cap_rate_decimal, "1")) if cap_rate_decimal > 0 else 0

    return PortfolioAnalyticsResponse(
        total_units=payload.total_units,
        occupied_units=payload.occupied_units,
        occupancy_rate_pct=str(occ),
        gross_rental_yield_pct=str(gross_yield),
        net_operating_yield_pct=str(net_yield),
        arrears_ratio_pct=str(arrears_ratio),
        arrears_cents=payload.arrears_cents,
        maintenance_cost_cents=payload.maintenance_cost_cents,
        open_tickets=payload.open_tickets,
        estimated_valuation_cents=payload.property_value_cents,
        income_cap_valuation_cents=income_cap_val,
        valuation_disclaimer="Educational estimate only; not a certified appraisal.",
    )


@app.post(
    "/api/v1/geospatial/search",
    response_model=GeoSearchResponse,
    dependencies=[Depends(verify_internal_key)],
)
def geospatial_search(payload: GeoSearchRequest):
    matched: List[GeoSearchItem] = []

    for c in payload.candidates:
        if payload.city and payload.city.lower() not in c.city.lower():
            continue
        if payload.property_type and payload.property_type != c.property_type:
            continue
        if payload.max_rent_cents is not None and c.asking_rent_cents > payload.max_rent_cents:
            continue

        dist = round(haversine_km(payload.latitude, payload.longitude, c.latitude, c.longitude), 2)
        if dist <= payload.radius_km:
            matched.append(GeoSearchItem(**c.model_dump(), distance_km=dist))

    matched.sort(key=lambda item: item.distance_km)

    total = len(matched)
    start = (payload.page - 1) * payload.limit
    end = start + payload.limit
    page_items = matched[start:end]

    if total > 0:
        rents = [m.asking_rent_cents for m in matched]
        avg_rent = round(sum(rents) / total)
        min_rent = min(rents)
        max_rent = max(rents)
        avg_dist = round(sum(m.distance_km for m in matched) / total, 2)
    else:
        avg_rent = min_rent = max_rent = 0
        avg_dist = 0.0

    return GeoSearchResponse(
        items=page_items,
        total=total,
        page=payload.page,
        limit=payload.limit,
        area_analytics=AreaAnalytics(
            matching_count=total,
            avg_rent_cents=avg_rent,
            min_rent_cents=min_rent,
            max_rent_cents=max_rent,
            avg_distance_km=avg_dist,
        ),
        approximation_note="Haversine spherical Earth approximation (R=6371km); straight-line distance, not driving distance.",
    )
