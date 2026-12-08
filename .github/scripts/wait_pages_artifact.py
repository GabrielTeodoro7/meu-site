"""Wait for the uploaded Pages artifact to be visible, never deploy a different copy."""
import json
import os
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


def wait_for_artifact(read, name, artifact_id, sleep=time.sleep):
    for delay in (1, 2, 4, 6, 6, 6, None):
        try:
            matches = [item for item in read() if item.get("name") == name]
        except HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504):
                raise RuntimeError(f"Artifact listing returned HTTP {error.code}") from None
            matches = []
        except (URLError, TimeoutError):
            matches = []
        if len(matches) > 1:
            raise RuntimeError("More than one artifact matches the current Pages attempt")
        if matches:
            item = matches[0]
            if item.get("id") != artifact_id or item.get("expired") is not False:
                raise RuntimeError("Visible artifact does not match the new upload")
            return
        if delay is not None:
            sleep(delay)
    raise RuntimeError("The current Pages artifact did not become visible within the retry window")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def main():
    root = os.environ["GITHUB_API_URL"].rstrip("/")
    slug = os.environ["GITHUB_REPOSITORY"]
    run = int(os.environ["GITHUB_RUN_ID"])
    name = os.environ["PAGES_ARTIFACT_NAME"]
    uploaded_id = int(os.environ["PAGES_ARTIFACT_ID"])
    token = os.environ["GH_TOKEN"]
    parsed = urlsplit(root)
    if parsed.scheme != "https" or not parsed.netloc or parsed.username or parsed.query or parsed.fragment or len(slug.split("/")) != 2 or uploaded_id <= 0:
        raise RuntimeError("Invalid GitHub Actions configuration")
    endpoint = f"{root}/repos/{slug}/actions/runs/{run}/artifacts?" + urlencode({"name": name})

    opener = build_opener(NoRedirect())

    def read():
        req = Request(endpoint, headers={
            "Accept": "application/vnd.github+json",
            "Authorization": "Bearer " + token,
        })
        with opener.open(req, timeout=5) as response:
            result = json.load(response)
        if not isinstance(result.get("artifacts"), list):
            raise RuntimeError("Unexpected artifact listing response")
        return result["artifacts"]

    wait_for_artifact(read, name, uploaded_id)
    # The Pages action uses a different listing service; allow brief propagation after REST sees it.
    time.sleep(4)
    print("The exact Pages artifact for this attempt is visible.")


if __name__ == "__main__":
    main()
