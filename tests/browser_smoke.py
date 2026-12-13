"""Optional Chromium test. Serve the project on localhost:8080 first."""
import json, os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    page = browser.new_page(viewport={'width': 1366, 'height': 900})
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.goto(os.getenv('APP_URL', 'http://localhost:8080/'))
    loc = page.locator
    click = page.click
    def button(text):
        page.get_by_role('button', name=text).first.click()
    assert loc('#btn-analyse').is_disabled()
    loc('#request-input').fill('Client: Need a logo, a business card and a brochure.\nPriya (freelancer): I will build 5 pages for 60k')
    loc('#request-input').press('Control+Enter')
    assert 'business card' in loc('#deliverables-list').inner_text()
    assert '60k' not in loc('#review-list').inner_text()
    assert page.evaluate('localStorage.length') == 0
    click('#autosave-toggle')
    loc('.brief-input').first.fill('Contact a@example.org, Rs 50000-60000, 12.12.2026 - 15.01.2027')
    click('#handoff summary')
    click('#include-fields')
    assert '[email]' in loc('#preview').input_value()
    assert 'Rs 50000-60000, 12.12.2026 - 15.01.2027' in loc('#preview').input_value()
    with page.expect_download() as dl:
        click('#download-preview')
    assert dl.value.path().read_text() == loc('#preview').input_value()
    loc('#deliverables-list input').first.press("Space")
    page.reload()
    assert loc('#deliverables-list input').first.is_checked()
    assert loc('.brief-input').first.input_value() == 'Contact a@example.org, Rs 50000-60000, 12.12.2026 - 15.01.2027'
    click('#btn-clear')
    assert loc('#handoff').is_hidden()
    click('#btn-undo')
    assert 'Priya' in loc('#request-input').input_value()
    click('#autosave-toggle')
    page.reload()
    assert loc('#btn-analyse').is_disabled()
    loc('#intake-dropzone').evaluate("""el => {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(['From: Client <client@example.org>\\nSubject: Design\\n\\nNeed a logo.\\n> Need 900 pages.'], 'mail.eml'));
        el.dispatchEvent(new DragEvent('drop', {bubbles:true,dataTransfer}));
    }""")
    loc('#handoff').wait_for()
    assert '900' not in loc('#review-list').inner_text()
    assert 'logo' in loc('#deliverables-list').inner_text().lower()
    click('#tab-btn-reply')
    for i in range(2):
        loc('#client-reply-input').fill('Budget is 50k INR.')
        button('Integrate client reply')
        assert 'Message thread (2)' in loc('#power-panel').inner_text()
    click('#tab-btn-scope')
    button('Load sample follow-up')
    button('Create change-request')
    assert 'Handover' in loc('#power-panel').inner_text()
    with page.expect_download() as dl:
        button('Download sign-off')
    assert 'Handover' in dl.value.path().read_text()
    click('#tab-btn-playbook')
    file = loc('#power-panel input[type=file]')
    data = dict(schemaVersion=1, name='Studio', redFlagWords=[], mandatoryQuestions=['Who owns final approval?'])
    file.set_input_files(dict(name='studio.json', mimeType='application/json', buffer=json.dumps(data).encode()))
    page.wait_for_function("document.querySelector('#preview').value.includes('Who owns final approval?')")
    with page.expect_download() as dl:
        button('Export .json')
    assert json.loads(dl.value.path().read_text())['name'] == 'Studio'
    button('Reset Playbook')
    page.wait_for_function("!document.querySelector('#preview').value.includes('Who owns final approval?')")
    file.set_input_files(dl.value.path())
    page.wait_for_function("document.querySelector('#preview').value.includes('Who owns final approval?')")
    click('#tab-btn-share')
    button('Preview read-only')
    loc('#shared-brief-banner').wait_for()
    button('Close shared view')
    click('#tab-btn-proof')
    button('Run Full')
    assert '29' in loc('#power-panel').inner_text()
    page.set_viewport_size({'width':390, 'height':844})
    click('#handoff summary')
    loc('#handoff').scroll_into_view_if_needed()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('Chromium journeys passed')
    browser.close()
