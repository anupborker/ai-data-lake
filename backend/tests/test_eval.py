import pytest
from app.ai_engine import AIQueryService

@pytest.fixture
def engine():
    return AIQueryService()

def test_ai_query_accuracy_and_latency(engine):
    # Test typical domain query
    result = engine.execute_query("How many total records are present?")
    
    assert result["status"] == "success"
    assert result["latency_ms"] < 5000  # Latency under 5 seconds
    assert any(char.isdigit() for char in result["answer"])  # Response contains numeric metric