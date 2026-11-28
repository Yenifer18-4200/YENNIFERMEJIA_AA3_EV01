"""Automated test for the service status endpoint."""


def test_health_check(store_client):
    response = store_client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "Virtual Store API"
