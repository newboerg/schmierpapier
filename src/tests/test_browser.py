"""Optional offline UI regression tests against the generated file.

Run with Playwright and a local Chrome/Chromium. Set SP_BROWSER=firefox or
SP_BROWSER=webkit to run against that Playwright browser instead.
"""
import json
import os
from pathlib import Path
import shutil
import unittest

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

ROOT = Path(__file__).resolve().parents[2]


@unittest.skipUnless(sync_playwright, "Optional browser tests need Playwright")
class BrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        engine = os.environ.get("SP_BROWSER", "chromium")
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        browser = getattr(pw, engine)
        executable = None
        if engine == "chromium":
            executable = shutil.which("google-chrome") or shutil.which("chromium")
        if not executable and not Path(browser.executable_path).exists():
            raise unittest.SkipTest(f"Install the Playwright browser {engine}")
        cls.browser = browser.launch(executable_path=executable)
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        p = self.browser.new_page(locale="de-DE", viewport={"width": 1500, "height": 1000})
        self.addCleanup(p.context.close)
        self.page = p
        self.js = p.evaluate
        self.press = p.keyboard.press
        self.errors = []
        p.on("pageerror", lambda exc: self.errors.append(str(exc)))
        p.set_default_timeout(6000)
        p.goto((ROOT / "schmierpapier.html").as_uri())
        p.click("#storageDecline")
        p.wait_for_selector("#keyboardNoticeDialog[open]")
        self.press("Escape")
        self.js("select(0)")

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def test_typing_navigation_and_fraction(self):
        for pair in ["1t", "p4", "xj", "2a", "vt", "4h"]:
            self.page.keyboard.down(pair[0])
            self.press(pair[1])
            self.page.keyboard.up(pair[0])
        self.assertEqual(self.js("Object.values(doc.pages[0]).join('')"), "1tp4xj2avt4h")
        self.press("ArrowUp")
        self.assertEqual(self.js("pos"), 12)
        self.js("select(COUNT - 7)")
        self.press("ArrowDown")
        self.assertEqual(self.js("pos"), 2273)
        self.js("settings.holdDelay=200; select(100)")
        self.page.keyboard.down("v")
        self.page.wait_for_selector("#inputDialog[open]")
        self.page.keyboard.down("v")
        self.page.keyboard.up("v")
        self.assertEqual(self.page.input_value("#inputDialogValue"), "")
        for value in ["1", "25"]:
            self.page.fill("#inputDialogValue", value)
            self.press("Enter")
        self.assertEqual(self.js("[doc.pages[0][101],doc.pages[0][140],doc.pages[0][141],doc.lines[0].length]"),
                         ["1", "2", "5", 1])
        self.press("Control+z")
        self.assertEqual(self.js("doc.lines[0].length"), 0)
        self.press("Control+y")
        self.assertEqual(self.js("doc.lines[0].length"), 1)

    def test_storage_and_tutorial(self):
        self.js("write('12,3'); dispatchEvent(new Event('pagehide'))")
        self.assertIsNone(self.js("localStorage.getItem(KEY)"))
        self.js("chooseStorage(true); addSheet('millimeter'); write('4'); startTutorial()")
        self.assertEqual(self.js("JSON.parse(localStorage.getItem(KEY)).pages[1][0]"), "4")
        self.js("endTutorial(); write('5'); dispatchEvent(new Event('pagehide'))")
        self.page.reload()
        self.page.wait_for_selector("#keyboardNoticeDialog[open]")
        self.press("Escape")
        self.assertEqual(self.js("[page, paperTypeAt(),doc.pages[page][1],doc.decimalMarks[0][1].text]"),
                         [1, "millimeter", "5", ","])
        self.js("write('6'); chooseStorage(false); dispatchEvent(new Event('pagehide'))")
        self.assertIsNone(self.js("localStorage.getItem(KEY)"))

    def test_labels_language_and_help(self):
        self.js("""doc.taskLabels[0][10]={text:'Hilfe',color:ink,height:1};
          doc.constructionPoints[0].push({x:25,y:30,color:ink,label:'Speichern'});
          doc.numberLines[0].push([2,4,14,4,ink,{10:'π'}]);render();beginNumberLabels(0,10)""")
        self.press("Escape")
        self.assertEqual(self.js("doc.numberLines[0][0][5][10]"), "π")
        for lang, term in [("en", "fraction"), ("fr", "fraction"), ("de", "Bruch")]:
            self.js("lang => setLanguage(lang)", lang)
            for element, source in [("cells", "Kariertes Rechenblatt"),
                                    ("editor", "Zeichen im ausgewählten Kästchen")]:
                self.assertEqual(self.page.get_attribute("#" + element, "aria-label"),
                                 self.js("text => tr(text)", source))
            self.js("openHelp()")
            self.page.fill("#helpSearch", term)
            self.assertGreater(self.page.locator("#helpContent article").count(), 0)
            self.js("closeHelp()")
            self.assertEqual(self.js("$('lineLayer').querySelector('.task-label').textContent"), "Hilfe")
            self.assertIn("Speichern", self.js("$('lineLayer').textContent"))
            self.assertEqual(self.js("['pi','PI'].map(s=>findSymbols(symbolSearchCatalog(),s)[0].symbol)"),
                             ["π", "Π"])

    def test_geometry_and_axis(self):
        self.js("select(820)")
        for start in ["beginKeyboardGeo()", "beginKeyboardCompass()", "toggleFunctionTemplate(true)"]:
            before = self.js("doc.pencilLines[0].length")
            self.js(start)
            for key in ["Enter", "Enter", "Enter", "ArrowRight", "ArrowRight", "Enter", "Escape"]:
                self.press(key)
            self.assertGreater(self.js("doc.pencilLines[0].length"), before, start)
        self.assertEqual(self.js("numberLineShape([2,5,14,5,ink],[],[],[[30,0,30,45]]).origin"), 20)
        self.assertEqual(self.js("normaliseNumberLabel('pi/2')"), "π/2")
        self.assertEqual(self.js("normaliseIntegralLimit('2pi+Omega')"), "2π+Ω")
        self.js("beginKeyboardGeo();$('name').focus();$('name').select()")
        self.page.keyboard.type("abc")
        self.assertEqual(self.page.input_value("#name"), "abc")

    def test_companion_cut_and_invalid_paste(self):
        self.js("""write('42');addSheet();travel(-1);select(0);beginKeyboardArea('cut');
          keyboardArea.cursor=[1,0];confirmKeyboardArea()""")
        def click_cell(col):
            self.js("""col=>{const el=document.querySelector('.companion'),r=el.getBoundingClientRect();
              el.dispatchEvent(new MouseEvent('click',{clientX:r.left+(7.5+5*col)*r.width/210,
                clientY:r.top+7.5*r.height/297,bubbles:true}));}""", col)
        click_cell(39)
        self.assertEqual(self.js("[page,region.phase,doc.pages[0][0]]"), [0, "place", "4"])
        click_cell(3)
        self.assertEqual(self.js("[page,doc.pages[1][3],doc.pages[1][4],document.querySelectorAll('.companion .cell').length]"),
                         [1, "4", "2", 0])
        self.js("restore(history,future)")
        self.assertEqual(self.js("doc.pages[0][1]"), "2")

    def test_export_and_examples(self):
        for name in ["beispiel.schmier", "beispiel-ML.schmier"]:
            self.page.set_input_files("#openFile", str(ROOT / name))
            if name == "beispiel-ML.schmier":
                self.page.click("#inputDialogAccept")
            self.page.wait_for_function("doc.pages.length===53")
            self.js("if ($('releaseDialog').open) $('releaseDialog').close()")
            self.assertEqual(self.js("""() => {
              const expected = doc.pages.reduce((sum,_,p)=>sum+occupiedCells(p).size,0);
              armed=true;corner=[5,5];drawPenPreview();preparePrint();
              const sheets=$('printSheets');
              const result=[sheets.children.length,sheets.querySelectorAll('.cell').length===expected,
                sheets.querySelectorAll('.corner-dot,.selected,.editor,[id]').length,page];
              sheets.remove();resetCorner();return result;
            }"""), [53, True, 0, 0])
        with self.page.expect_download() as download:
            self.js("travel(1);saveFile()")
        saved = json.loads(download.value.path().read_text(encoding="utf-8"))
        self.assertEqual(saved["activePage"], 0)
        self.assertEqual(saved["savedWith"], self.js("APP_VERSION"))
        self.assertEqual(self.js("""async () => {
          const full=await renderExportPage(0);
          const part=await renderExportPage(0,doc,settings.font,{x:4,y:1,w:6,h:4});
          const a=full.getContext('2d').getImageData(200,80,240,160).data;
          const b=part.getContext('2d').getImageData(0,0,240,160).data;
          return [part.width,part.height,a.filter((v,i)=>Math.abs(v-b[i])>5).length<500];
        }"""), [240, 160, True])

    def test_marker_strike_eraser_and_mouse_line(self):
        p = self.page
        self.js("write('x');select(0);beginKeyboardArea('marker5')")
        self.press("ArrowRight")
        self.press("Enter")
        self.assertEqual(self.js("Object.keys(doc.highlights[0]).length"), 2)
        self.js("beginKeyboardArea('strike')")
        self.press("Enter")
        self.assertEqual(self.js("doc.freehand[0].length"), 1)
        self.js("doc.lines[0]=[[1,2,2,2,ink],[2,2,3,2,ink]];beginKeyboardArea('erase')")
        self.press("Enter")
        self.assertEqual(self.js("[tool,doc.pages[0][0],doc.freehand[0].length,doc.lines[0].length,doc.lines[0][0][0]]"),
                         ["pen", "x", 0, 2, 1])
        self.js("beginKeyboardArea('erase')")
        self.press("ArrowDown")
        self.press("Enter")
        self.assertEqual(self.js("doc.lines[0].map(line => line[0])"), [2])
        r = p.locator("#paper").bounding_box()
        def move(x, y):
            p.mouse.move(r["x"] + r["width"] * x / 210, r["y"] + r["height"] * y / 297)
        for expected in [2, 1]:
            move(31, 31)
            move(40, 40)
            p.wait_for_selector("#paper .corner-dot")
            p.mouse.down(button="right")
            move(60, 40)
            self.assertEqual(p.locator("#paper .line-preview").count(), 1)
            p.mouse.up(button="right")
            self.assertEqual(self.js("doc.lines[0].length"), expected)

    def test_symbols_keypad_and_layers(self):
        self.js("""toggleKeypad(true);
          for (const k of ['3','Decimal','1','4','Multiply','2','Enter']) pressKeypadKey('Numpad'+k);
          toggleKeypad(false);""")
        self.assertEqual(self.js("[Object.values(doc.pages[0]).join(''), doc.decimalMarks[0][0].text]"),
                         ["314·2=", ","])
        self.js("select(80);write('x');toggleSmallMode('powers');write('1');write('2');toggleSmallMode('powers')")
        self.assertEqual(self.js("nodes[80].textContent"), "x12")
        self.js("select(160);toggleLargeMode();write('3,14');toggleLargeMode()")
        self.assertEqual(self.js("[doc.tallBrackets[0].length,doc.decimalMarks[0][160].text]"), [3, ","])
        self.js("select(400);beginStretchBracket('∫',1,{limits:{lower:'0',upper:'2π'}})")
        self.press("ArrowDown")
        self.press("Enter")
        self.assertEqual(self.js("[doc.powers[0][400].text,doc.carries[0][480].text]"), ["2π", "0"])
        self.js("select(480)")
        self.press("Delete")
        self.assertTrue(self.js("!doc.carries[0][480] && !doc.powers[0][400]"))
        self.press("F2")
        self.page.fill("#symbolSearchInput", "pi")
        self.press("Enter")
        self.assertEqual(self.js("doc.pages[0][480]"), "π")

    def test_settings_shortcuts_and_pages(self):
        self.page.click("#settingsOpen")
        self.page.click("#shortcutsOpen")
        self.page.click('[data-shortcut="symbolSearch"] button')
        self.press("F1")
        self.assertTrue(self.page.is_disabled("#shortcutSave"))
        self.assertEqual(self.page.locator("#shortcutList .shortcut-conflict").count(), 2)
        self.page.click("#shortcutReset")
        self.page.check("#combineEnter")
        self.page.click("#shortcutSave")
        self.page.select_option("#themeChoice", "dark")
        self.page.check("#darkPaper")
        self.page.select_option("#writingFont", "console")
        self.page.select_option("#toolbarPosition", "left")
        self.page.click('#settingsForm [type="submit"]')
        self.js("select(0)")
        self.press("Enter")
        self.assertEqual(self.js("[doc.pages[0][0],settings.font,document.documentElement.dataset.darkPaper]"),
                         ["=", "console", "true"])
        self.js("addSheet();addSheet('millimeter');addSheet();$('pageEdgePrevious').click()")
        self.assertEqual(self.js("page"), 1)
        self.js("$('pageEdgeNext').click()")
        self.assertEqual(self.js("[page,paperTypeAt()]"), [2, "millimeter"])
        self.js("setZoom(.1);setZoom(null);$('remove').click()")
        self.page.click("#inputDialogAccept")
        self.assertEqual(self.js("[doc.pages.length,paperTypeAt()]"), [3, "squared"])
        self.js("restore(history,future)")
        self.assertEqual(self.js("[doc.pages.length,paperTypeAt()]"), [4, "millimeter"])

    def test_image_and_freehand(self):
        self.js("""async () => {
          const canvas = document.createElement('canvas');
          canvas.getContext('2d').fillRect(0,0,300,150);
          startImageSession();
          const blob = await new Promise(done=>canvas.toBlob(done));
          await acceptImageFile(new File([blob],'test.png',{type:'image/png'}));
          zoomImage(1.2);
          await applyImageSession();
        }""")
        self.assertEqual(self.js("validate(documentForSave()).images[0].length"), 1)
        self.js("""() => {
          const r=$('paper').getBoundingClientRect();
          for(const [type, x] of [['pointerdown',45],['pointermove',47],['pointerup',49]]) {
            $('paper').dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'pen',
              pointerId:23,clientX:r.left+x,clientY:r.top+100,button:0,buttons:type==='pointerup'?0:1}));
          }
        }""")
        self.assertEqual(self.js("doc.freehand[0][0].points.length"), 3)
        self.js("eraseKeyboardRectangle({x:0,y:0,w:1,h:1})")
        self.assertEqual(self.js("[doc.images[0].length,doc.freehand[0].length]"), [0, 1])

    def test_replace_document_during_cut(self):
        self.js("addSheet();write('A');select(0);beginKeyboardArea('cut');confirmKeyboardArea()")
        self.page.set_input_files("#openFile", {
            "name": "new.schmier", "mimeType": "application/json",
            "buffer": json.dumps({"name": "New", "grid": "inset-a4", "version": 1, "pages": [{"0": "X"}]}).encode(),
        })
        self.page.click("#inputDialogAccept")
        self.page.wait_for_function("doc.name==='New'")
        self.assertEqual(self.js("[page,region,keyboardArea,doc.pages[0][0]]"), [0, None, None, "X"])

    def test_partial_symbol_selection_and_keyboard_line(self):
        self.js("""select(200);beginStretchBracket('∫',1,{limits:{lower:'0',upper:'2π'}});
            setStretchBracketRow(8);commitStretchBracket();select(200);
            beginKeyboardArea('cut');confirmKeyboardArea();select(203);confirmKeyboardArea()""")
        self.assertEqual(self.js("[doc.powers[0][200]?.text,doc.carries[0][320]?.text,doc.powers[0][203]]"),
                         ["2π", "0", None])
        self.page.keyboard.down("ArrowLeft")
        self.press("ArrowRight")
        self.page.keyboard.up("ArrowLeft")
        self.press("ArrowLeft")
        self.press("Enter")
        self.assertEqual(self.js("doc.lines[0][0].slice(0,4)"), [5, 7, 3, 7])

    def test_pdf_snapshot_and_file_settings(self):
        self.js("applySettings({...settings,font:'console'});write('X')")
        self.page.set_input_files("#openFile", {
            "name": "new.schmier", "mimeType": "application/json",
            "buffer": json.dumps({"name": "New", "grid": "inset-a4", "version": 1,
                                  "settings": {"font": "handwriting"}, "pages": [{}, {"0": "Y"}]}).encode(),
        })
        self.page.click("#inputDialogAccept")
        self.page.wait_for_function("doc.name==='New'")
        self.js("if ($('releaseDialog').open) $('releaseDialog').close()")
        self.assertEqual(self.js("settings.font"), "handwriting")
        self.js("restore(history,future)")
        self.assertEqual(self.js("[settings.font,doc.pages[0][0]]"), ["console", "X"])
        self.js("restore(future,history)")
        self.assertEqual(self.js("settings.font"), "handwriting")
        with self.page.expect_download(timeout=15000) as download:
            self.js("""() => { const task=pdfExport(); addSheet(); doc.name='Changed'; return task; }""")
        pdf = download.value.path().read_bytes()
        self.assertEqual(download.value.suggested_filename, "New.pdf")
        self.assertTrue(pdf.startswith(b"%PDF-"))
        self.assertEqual(pdf.count(b"/Type /Page "), 2)

    def test_long_press_menus_and_hint_sheet(self):
        self.js("settings.holdDelay=200; select(100)")
        for key, menu in [("8", "bracketOpenMenu"), ("9", "bracketCloseMenu"),
                          ("q", "rootChoiceMenu"), ("i", "integralChoiceMenu"),
                          ("z", "miscMenu"), ("l", "logicMenu"), ("m", "setsMenu"),
                          ("p", "greekMenu"), ("Enter", "relationMenu")]:
            self.page.keyboard.down(key)
            self.page.wait_for_selector(f"#{menu} .menu-current")
            self.page.keyboard.up(key)
            self.press("ArrowRight")
            self.press("Escape")
            self.assertTrue(self.page.locator("#" + menu).is_hidden())
        self.assertEqual(self.js("Object.keys(doc.pages[0]).length"), 0)
        self.js("toggleShortcutHints();updateShortcutHints()")
        self.assertGreater(self.page.locator(".shortcut-key-hint").count(), 10)
        self.assertIn("F2", self.js("shortcutSheetElement().textContent"))

    def test_invalid_load_and_preview_isolation(self):
        self.js("write('123');addSheet();write('abc');travel(-1)")
        self.page.once("dialog", lambda dialog: dialog.accept())
        with self.page.expect_event("dialog"):
            self.page.set_input_files("#openFile", {
                "name": "invalid.schmier", "mimeType": "application/json",
                "buffer": b'{"version":1,"name":"Broken","grid":"inset-a4","pages":[{"2280":"a"}]}',
            })
        self.assertEqual(self.js("[doc.pages.length,doc.pages[0][0],doc.pages[1][0]]"), [2, "1", "a"])
        self.assertTrue(self.js("""() => {
          const other=document.querySelector('.companion');
          write('4'); keyboardChord(true); preparePrint();
          return other===document.querySelector('.companion') && $('paper').querySelector('.keyboard-line-preview') &&
            !document.querySelector('#printSheets .keyboard-line-preview,.companion .keyboard-line-preview');
        }"""))
