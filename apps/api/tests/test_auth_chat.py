from fastapi.testclient import TestClient

from app.main import app


def test_auth_and_chat_session_flow() -> None:
    with TestClient(app) as client:
        register_response = client.post(
            "/api/auth/register",
            json={
                "email": "student@example.com",
                "password": "supersecret",
                "name": "Student",
            },
        )
        assert register_response.status_code == 201

        login_response = client.post(
            "/api/auth/login",
            json={
                "email": "student@example.com",
                "password": "supersecret",
            },
        )
        assert login_response.status_code == 200
        tokens = login_response.json()
        assert "access_token" in tokens
        assert "refresh_token" in tokens

        me_response = client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {tokens['access_token']}"},
        )
        assert me_response.status_code == 200
        assert me_response.json()["email"] == "student@example.com"

        session_response = client.post(
            "/api/chat/sessions",
            json={"title": "Physics practice"},
            headers={"Authorization": f"Bearer {tokens['access_token']}"},
        )
        assert session_response.status_code == 201
        session_id = session_response.json()["id"]

        sessions_response = client.get(
            "/api/chat/sessions",
            headers={"Authorization": f"Bearer {tokens['access_token']}"},
        )
        assert sessions_response.status_code == 200
        assert len(sessions_response.json()) == 1

        messages_response = client.get(
            f"/api/chat/sessions/{session_id}/messages",
            headers={"Authorization": f"Bearer {tokens['access_token']}"},
        )
        assert messages_response.status_code == 200
        assert messages_response.json() == []

        refresh_response = client.post(
            "/api/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )
        assert refresh_response.status_code == 200

        delete_response = client.delete(
            f"/api/chat/sessions/{session_id}",
            headers={"Authorization": f"Bearer {tokens['access_token']}"},
        )
        assert delete_response.status_code == 204
