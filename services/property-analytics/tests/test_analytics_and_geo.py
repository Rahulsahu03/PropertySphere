import time
from fastapi.testclient import TestClient
from app.main import INTERNAL_API_KEY, app, haversine_km

client = TestClient(app)
HEADERS = {"X-Internal-Api-Key": INTERNAL_API_KEY}


def test_health_and_ready():
    r1 = client.get("/health")
    r2 = client.get("/ready")
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r1.json()["status"] == "ok"


def test_analytics_requires_internal_key():
    res = client.post(
        "/api/v1/analytics/portfolio",
        json={
            "total_units": 10,
            "occupied_units": 8,
            "annual_rent_cents": 24000000,
            "property_value_cents": 400000000,
            "arrears_cents": 500000,
            "maintenance_cost_cents": 1200000,
        },
    )
    assert res.status_code == 401


def test_analytics_decimal_calculations():
    res = client.post(
        "/api/v1/analytics/portfolio",
        headers=HEADERS,
        json={
            "total_units": 25,
            "occupied_units": 20,
            "annual_rent_cents": 60000000,
            "property_value_cents": 1000000000,
            "arrears_cents": 1500000,
            "maintenance_cost_cents": 5000000,
            "open_tickets": 3,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["occupancy_rate_pct"] == "80.00"
    assert data["gross_rental_yield_pct"] == "6.00"
    assert data["net_operating_yield_pct"] == "5.50"
    assert data["arrears_ratio_pct"] == "2.50"
    assert data["income_cap_valuation_cents"] == 1000000000
    assert "Educational estimate" in data["valuation_disclaimer"]


def test_analytics_invalid_occupied_exceeds_total():
    res = client.post(
        "/api/v1/analytics/portfolio",
        headers=HEADERS,
        json={
            "total_units": 5,
            "occupied_units": 8,
            "annual_rent_cents": 100000,
            "property_value_cents": 1000000,
            "arrears_cents": 0,
            "maintenance_cost_cents": 0,
        },
    )
    assert res.status_code == 422


def test_geospatial_search_and_benchmark():
    # Seattle -> Capitol Hill (~1 km), Ballard (~7.5 km), Austin (~2850 km)
    candidates = [
        {
            "id": "1",
            "title": "Capitol Hill Loft",
            "city": "Seattle",
            "state": "WA",
            "property_type": "CONDO",
            "latitude": 47.6142,
            "longitude": -122.3260,
            "asking_rent_cents": 225000,
            "bedrooms": 1,
            "bathrooms": 1.0,
            "area_sq_ft": 680,
        },
        {
            "id": "2",
            "title": "Ballard Townhome",
            "city": "Seattle",
            "state": "WA",
            "property_type": "TOWNHOUSE",
            "latitude": 47.6665,
            "longitude": -122.3845,
            "asking_rent_cents": 420000,
            "bedrooms": 3,
            "bathrooms": 2.5,
            "area_sq_ft": 1640,
        },
        {
            "id": "3",
            "title": "Austin Courtyard",
            "city": "Austin",
            "state": "TX",
            "property_type": "APARTMENT",
            "latitude": 30.2455,
            "longitude": -97.7501,
            "asking_rent_cents": 195000,
            "bedrooms": 1,
            "bathrooms": 1.0,
            "area_sq_ft": 740,
        },
    ]

    res = client.post(
        "/api/v1/geospatial/search",
        headers=HEADERS,
        json={
            "latitude": 47.6062,
            "longitude": -122.3321,
            "radius_km": 25,
            "candidates": candidates,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 2
    assert body["items"][0]["id"] == "1"
    assert body["items"][1]["id"] == "2"
    assert body["area_analytics"]["min_rent_cents"] == 225000
    assert body["area_analytics"]["max_rent_cents"] == 420000

    # Benchmark 500 candidates
    bulk = [
        {**candidates[0], "id": f"b-{i}", "latitude": 47.6062 + (i % 10) * 0.01}
        for i in range(500)
    ]
    t0 = time.perf_counter()
    bench = client.post(
        "/api/v1/geospatial/search",
        headers=HEADERS,
        json={"latitude": 47.6062, "longitude": -122.3321, "radius_km": 50, "candidates": bulk},
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000
    assert bench.status_code == 200
    assert elapsed_ms < 250


def test_geospatial_invalid_coordinates():
    res = client.post(
        "/api/v1/geospatial/search",
        headers=HEADERS,
        json={"latitude": 99.0, "longitude": -122.3321, "radius_km": 10, "candidates": []},
    )
    assert res.status_code == 422


def test_haversine_known_distance():
    # Seattle to Portland ~ 233 km
    dist = haversine_km(47.6062, -122.3321, 45.5152, -122.6784)
    assert 225 < dist < 245
