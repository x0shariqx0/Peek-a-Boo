"""Public pages, sign-in, registration and sign-out."""

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from conftest import login, snap, unique_email, wait


def test_landing_page(driver, base_url):
    driver.get(base_url + "/")
    heading = wait(driver).until(EC.visibility_of_element_located((By.TAG_NAME, "h1")))
    assert heading.text.strip()
    assert driver.find_elements(By.CSS_SELECTOR, "a[href='/login']")
    assert driver.find_elements(By.CSS_SELECTOR, "a[href='/register']")
    snap(driver, "01-landing")


def test_dashboard_requires_sign_in(driver, base_url):
    driver.get(base_url + "/dashboard")
    wait(driver).until(EC.url_contains("/login"))
    assert driver.find_element(By.ID, "login-email").is_displayed()
    snap(driver, "02-dashboard-redirects-to-login")


def test_bad_credentials_show_an_error(driver, base_url):
    # An unknown account: the admin's lockout counter is never touched.
    driver.get(base_url + "/login")
    wait(driver).until(EC.element_to_be_clickable((By.ID, "login-email"))).send_keys(unique_email("nobody"))
    driver.find_element(By.ID, "login-password").send_keys("wrong-password-123")
    driver.find_element(By.CSS_SELECTOR, "button[type=submit]").click()
    alert = wait(driver).until(EC.visibility_of_element_located((By.CSS_SELECTOR, "form [role=alert]")))
    assert alert.text.strip()
    assert "/login" in driver.current_url
    snap(driver, "03-bad-credentials")


def test_admin_sign_in_and_sign_out(admin, base_url):
    # The admin sees the admin section of the navigation.
    nav = wait(admin).until(EC.presence_of_element_located((By.CSS_SELECTOR, "nav[aria-label=Main]")))
    assert nav.find_elements(By.CSS_SELECTOR, "a[href='/dashboard/admin']")
    snap(admin, "04-admin-dashboard")

    wait(admin).until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[aria-label='Log out']"))).click()
    wait(admin).until(lambda d: "/dashboard" not in d.current_url)

    # The session is gone: the dashboard sends us back to sign-in.
    admin.get(base_url + "/dashboard")
    wait(admin).until(EC.url_contains("/login"))


def test_register_a_new_user(driver, base_url):
    email = unique_email()
    password = "e2e-Passw0rd-" + email[4:10]
    driver.get(base_url + "/register")
    wait(driver).until(EC.element_to_be_clickable((By.ID, "register-name"))).send_keys("E2E Test User")
    driver.find_element(By.ID, "register-email").send_keys(email)
    driver.find_element(By.ID, "register-password").send_keys(password)
    driver.find_element(By.ID, "register-confirm").send_keys(password)
    driver.find_element(By.CSS_SELECTOR, "button[type=submit]").click()
    wait(driver).until(EC.url_matches(r"/dashboard/?$"))

    # A normal user has no admin links.
    nav = wait(driver).until(EC.presence_of_element_located((By.CSS_SELECTOR, "nav[aria-label=Main]")))
    assert not nav.find_elements(By.CSS_SELECTOR, "a[href='/dashboard/admin']")
    snap(driver, "05-new-user-dashboard")

    # And can sign in again with the new account.
    wait(driver).until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[aria-label='Log out']"))).click()
    wait(driver).until(lambda d: "/dashboard" not in d.current_url)
    login(driver, email, password)
