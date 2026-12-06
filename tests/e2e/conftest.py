"""Selenium end-to-end tests against a running Peek-a-Boo stack.

Environment:
  PKB_URL              base URL of the web app (default http://localhost:3000)
  PKB_ADMIN_EMAIL      admin account (default admin@peekaboo.local)
  PKB_ADMIN_PASSWORD   its password (required; see tests/e2e/README.md)
  HEADED=1             show the browser instead of running headless
  CHROME_BIN           a Chrome/Chromium binary; by default Selenium Manager
                       finds or downloads Chrome and a matching chromedriver
  PKB_LIFT_TIMEOUT_S   how long to wait for a lift (default 300)
  PKB_SCREENSHOTS      a folder: save a screenshot at each checked step
                       (evidence for a test report)

Screenshots and page sources of failed tests go to tests/e2e/artifacts/.
"""

import os
import re
import uuid
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
BINARIES = REPO / "tests" / "binaries"
ARTIFACTS = HERE / "artifacts"

BASE_URL = os.environ.get("PKB_URL", "http://localhost:3000").rstrip("/")
ADMIN_EMAIL = os.environ.get("PKB_ADMIN_EMAIL", "admin@peekaboo.local")
ADMIN_PASSWORD = os.environ.get("PKB_ADMIN_PASSWORD", "")
LIFT_TIMEOUT_S = int(os.environ.get("PKB_LIFT_TIMEOUT_S", "300"))
SCREENSHOTS = os.environ.get("PKB_SCREENSHOTS", "")


def pytest_configure(config):
    if not ADMIN_PASSWORD:
        raise pytest.UsageError(
            "PKB_ADMIN_PASSWORD is not set. Read it with:\n"
            "  docker compose exec -T web cat /run/pkb/admin_password"
        )


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture
def driver():
    opts = webdriver.ChromeOptions()
    if os.environ.get("HEADED") != "1":
        opts.add_argument("--headless=new")
    opts.add_argument("--window-size=1440,960")
    opts.add_argument("--no-sandbox")            # CI containers run without user namespaces
    opts.add_argument("--disable-dev-shm-usage")
    if os.environ.get("CHROME_BIN"):
        opts.binary_location = os.environ["CHROME_BIN"]
    drv = webdriver.Chrome(options=opts)
    drv.set_page_load_timeout(60)
    yield drv
    drv.quit()


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    rep = outcome.get_result()
    if rep.when == "call" and rep.failed:
        drv = item.funcargs.get("driver")
        if drv is not None:
            ARTIFACTS.mkdir(exist_ok=True)
            name = re.sub(r"[^\w.-]", "_", item.nodeid)
            drv.save_screenshot(str(ARTIFACTS / f"{name}.png"))
            (ARTIFACTS / f"{name}.html").write_text(drv.page_source, encoding="utf-8")


def snap(drv, name):
    """Save a screenshot of the current step when PKB_SCREENSHOTS is set."""
    if SCREENSHOTS:
        Path(SCREENSHOTS).mkdir(parents=True, exist_ok=True)
        drv.save_screenshot(str(Path(SCREENSHOTS) / f"{name}.png"))


def wait(drv, timeout=20):
    return WebDriverWait(drv, timeout, poll_frequency=0.25)


def login(drv, email, password):
    """Sign in through the login form and wait for the dashboard."""
    drv.get(f"{BASE_URL}/login")
    wait(drv).until(EC.element_to_be_clickable((By.ID, "login-email"))).send_keys(email)
    drv.find_element(By.ID, "login-password").send_keys(password)
    drv.find_element(By.CSS_SELECTOR, "button[type=submit]").click()
    wait(drv).until(EC.url_matches(r"/dashboard/?$"))


@pytest.fixture
def admin(driver):
    """A driver signed in as the admin."""
    login(driver, ADMIN_EMAIL, ADMIN_PASSWORD)
    return driver


def unique_email(prefix="e2e"):
    return f"{prefix}-{uuid.uuid4().hex[:10]}@example.com"
