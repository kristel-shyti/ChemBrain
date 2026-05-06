from typing import Any

import httpx


class ExternalAPIError(RuntimeError):
    def __init__(self, service: str, message: str):
        super().__init__(f"{service}: {message}")
        self.service = service
        self.message = message


async def get_json(
    client: httpx.AsyncClient,
    service: str,
    url: str,
    *,
    params: dict[str, Any] | None = None,
) -> dict[str, Any]:
    try:
        response = await client.get(url, params=params)
        response.raise_for_status()
        data = response.json()
    except httpx.TimeoutException as exc:
        raise ExternalAPIError(service, "request timed out") from exc
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        if status == 429:
            message = "rate limited"
        else:
            message = f"HTTP {status}"
        raise ExternalAPIError(service, message) from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise ExternalAPIError(service, "unavailable or malformed response") from exc

    if not isinstance(data, dict):
        raise ExternalAPIError(service, "malformed response")
    if data.get("errors"):
        message = data["errors"][0].get("message", "GraphQL error")
        raise ExternalAPIError(service, message)
    return data


async def post_json(
    client: httpx.AsyncClient,
    service: str,
    url: str,
    *,
    json: dict[str, Any],
) -> dict[str, Any]:
    try:
        response = await client.post(url, json=json)
        response.raise_for_status()
        data = response.json()
    except httpx.TimeoutException as exc:
        raise ExternalAPIError(service, "request timed out") from exc
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        if status == 429:
            message = "rate limited"
        else:
            message = f"HTTP {status}"
        raise ExternalAPIError(service, message) from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise ExternalAPIError(service, "unavailable or malformed response") from exc

    if not isinstance(data, dict):
        raise ExternalAPIError(service, "malformed response")
    return data
