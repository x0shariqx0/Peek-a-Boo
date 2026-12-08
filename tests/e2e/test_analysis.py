"""Upload, triage, lift, the IR workspace and artifact download."""

import re

from selenium.common.exceptions import ElementClickInterceptedException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from conftest import BINARIES, LIFT_TIMEOUT_S, snap, wait

# tests/binaries/stack_args.exe: small, lifts in seconds, 7 functions.
SAMPLE = BINARIES / "stack_args.exe"
SAMPLE_FUNCTIONS = 7


def open_new_analysis(drv, base_url):
    drv.get(base_url + "/dashboard/new-analysis")
    return wait(drv).until(EC.presence_of_element_located((By.ID, "file-upload")))


def submit_button(drv):
    return drv.find_element(By.XPATH, "//button[normalize-space()='Analyze and lift' or normalize-space()='Analyze binary']")


def click(drv, element):
    """Click like a user; if a toast covers the element, click it directly.

    Error toasts (sonner) appear bottom-right, over the sticky submit button.
    """
    try:
        element.click()
    except ElementClickInterceptedException:
        drv.execute_script("arguments[0].click();", element)


def refusal_alerts(drv):
    return [
        el for el in drv.find_elements(By.XPATH, "//div[@role='alert'][contains(., 'Not a PE file')]")
        if el.is_displayed()
    ]


def tab_badge(drv, tab_id):
    """The state badge of a job tab (e.g. 'completed'), lower case."""
    badges = drv.find_elements(By.CSS_SELECTOR, f"#tab-{tab_id} .pkb-badge")
    return badges[0].text.strip().lower() if badges else ""


def test_non_pe_file_is_refused(admin, base_url, tmp_path):
    fake = tmp_path / "not-a-binary.exe"
    fake.write_text("this is plain text, not a PE image\n" * 4)

    open_new_analysis(admin, base_url).send_keys(str(fake))

    # The header probe in the browser refuses it at once (no upload yet).
    wait(admin).until(lambda d: len(refusal_alerts(d)) >= 1)
    assert "no MZ signature" in refusal_alerts(admin)[0].text
    # Lifting is switched off for a file that is not a PE image.
    lift_switch = (By.ID, "lift-enabled")
    wait(admin).until(EC.element_located_selection_state_to_be(lift_switch, False))
    assert not admin.find_element(*lift_switch).is_enabled()
    snap(admin, "06-non-pe-refused")

    # Submitting anyway shows the form error too, and no job is created.
    click(admin, submit_button(admin))
    wait(admin).until(lambda d: len(refusal_alerts(d)) >= 2)
    assert "/dashboard/new-analysis" in admin.current_url


def test_upload_triage_lift_and_download(admin, base_url):
    assert SAMPLE.is_file(), f"missing test binary {SAMPLE}"

    open_new_analysis(admin, base_url).send_keys(str(SAMPLE))
    # The header probe recognises an x64 image, so lifting stays on.
    wait(admin).until(lambda d: submit_button(d).text.strip() == "Analyze and lift")
    assert admin.find_element(By.ID, "lift-enabled").is_selected()
    snap(admin, "07-upload-x64-probe")
    click(admin, submit_button(admin))

    wait(admin).until(EC.url_matches(r"/dashboard/jobs/[\w-]+$"))
    job_id = admin.current_url.rstrip("/").rsplit("/", 1)[-1]
    # The heading shows the job id until the job loads, then the file name.
    wait(admin).until(EC.text_to_be_present_in_element((By.TAG_NAME, "h1"), SAMPLE.name))

    # Triage and lift both finish (the page follows them live).
    wait(admin, LIFT_TIMEOUT_S).until(
        lambda d: tab_badge(d, "triage") in {"completed", "failed"} and tab_badge(d, "lift") in {"completed", "failed", "rejected"}
    )
    assert tab_badge(admin, "triage") == "completed"
    assert tab_badge(admin, "lift") == "completed"
    snap(admin, "08-job-overview-completed")

    # Triage tab renders the report.
    admin.find_element(By.ID, "tab-triage").click()
    wait(admin, 60).until(EC.visibility_of_element_located((By.XPATH, "//*[@id='panel-triage']//h2|//*[@id='panel-triage']//h3")))
    snap(admin, "09-triage-report")

    # The IR workspace lists the lifted functions.
    admin.find_element(By.ID, "tab-lift").click()
    wait(admin, 60).until(EC.visibility_of_element_located((By.ID, "fn-search")))
    status = wait(admin, 60).until(
        lambda d: next(
            (m for m in [re.search(r"(\d+) in report", d.find_element(By.ID, "panel-lift").text)] if m),
            None,
        )
    )
    assert int(status.group(1)) == SAMPLE_FUNCTIONS
    assert admin.find_elements(By.CSS_SELECTOR, "#panel-lift [role=listitem]")
    snap(admin, "10-ir-workspace")

    # The IR artifact downloads through the API with the browser's session.
    admin.find_element(By.ID, "tab-artifacts").click()
    link = wait(admin, 30).until(
        EC.presence_of_element_located((By.XPATH, "//a[contains(@href, '/artifacts/clean.ll')]"))
    )
    href = link.get_attribute("href")
    snap(admin, "11-artifacts")
    assert f"/api/jobs/{job_id}/artifacts/" in href
    result = admin.execute_async_script(
        """
        const [url, done] = arguments;
        fetch(url).then(async (r) => {
          const b = new Uint8Array(await r.arrayBuffer());
          done({ status: r.status, size: b.length, head: Array.from(b.slice(0, 4)) });
        }).catch((e) => done({ status: 0, error: String(e) }));
        """,
        href,
    )
    assert result["status"] == 200, result
    assert result["size"] > 1000
    if href.endswith(".zst"):
        assert result["head"] == [0x28, 0xB5, 0x2F, 0xFD], "not a zstd stream"
