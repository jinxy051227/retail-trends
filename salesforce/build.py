import re
from pathlib import Path
root = Path(__file__).resolve().parent.parent
def read(name):
    return (root / name).read_text(encoding="utf8")
page = read("index.html").split("\n",1)[1]
def replace_once(old, new):
    global page
    assert page.count(old)==1, old
    page=page.replace(old,new)
replace_once('<html lang="ja">','<html lang="ja"><head>')
replace_once('</style>\n<header>', '</style></head><body>\n<header>')
replace_once('Retail Trends</b>','Retail Trends ・ Salesforce</b>')
replace_once('<div id="explain"></div>', '<div id="explain"></div>'+read("salesforce/panel.html"))
replace_once('function resetPlanning(demoMode){',read("salesforce/review.js")+'\nfunction resetPlanning(demoMode){')
replace_once("\n}\n$('branch').onchange", "\n reviewPaint();\n}\n$('branch').onchange")
replace_once("</script></html>", "showPlan(true);\n</script></body></html>")
replace_once('外部送信・保存はありません。','CSV の明細はブラウザー内で処理します。')
# Visualforce parses the markup as XML. Keep inline JS untouched.
markup, scripts = page.split('<script id="engine">', 1)
markup = markup.replace(' hidden>', ' hidden="hidden">')
markup = re.sub(r'<(meta|input)([^>]*)>', r'<\1\2 />', markup)
page = markup + '<script id="engine">' + scripts
assert '{!' not in page
prefix='<apex:page controller="RetailTrendTasks" showHeader="false" sidebar="false" standardStylesheets="false" applyHtmlTag="false" applyBodyTag="false" docType="html-5.0">\n'
(root/'force-app/main/default/pages/RetailTrends.page').write_text(prefix+page+'</apex:page>\n',encoding='utf8')
