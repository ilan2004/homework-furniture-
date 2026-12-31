"""Builds the printed meeting handout. Run: python3 build.py && node pdf.js"""
import pathlib
here = pathlib.Path(__file__).parent
G, O, K, L = '#0f3d36', '#e24b2b', '#1a1a1a', '#ecebe4'
logo = (here / 'aprodac-logo.svg').read_text()

def svg(body, vb='0 0 120 100', cls='art'):
    return (f'<svg class="{cls}" viewBox="{vb}" fill="none" stroke="{G}" stroke-width="2.4" '
            f'stroke-linecap="round" stroke-linejoin="round">{body}</svg>')

def chair(back='#fff', arms='#fff', seat='#fff', base='#fff', stroke=G, dash='', t=''):
    d = f'stroke-dasharray="{dash}"' if dash else ''
    return f'''<g stroke="{stroke}" {d} transform="{t}">
<path d="M24 80v9M96 80v9"/>
<path fill="{back}" d="M30 54V27a13 13 0 0 1 13-13h34a13 13 0 0 1 13 13v27z"/>
<rect fill="{base}" x="30" y="66" width="60" height="14"/>
<rect fill="{seat}" x="30" y="51" width="60" height="16" rx="5"/>
<rect fill="{arms}" x="14" y="41" width="18" height="39" rx="8"/>
<rect fill="{arms}" x="88" y="41" width="18" height="39" rx="8"/></g>'''
full = dict(back=G, arms=G, seat=O, base=G, stroke='#fff')

A = {}
A['listen'] = svg('<path fill="#fff" d="M12 6h96a6 6 0 0 1 6 6v60a6 6 0 0 1-6 6H46L30 94V78H12a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z"/>'
                  + chair(seat=O, t='translate(24 6) scale(.62)'))
A['see'] = svg(chair(t='translate(14 0) scale(.86)') +
   f'<g stroke="{O}"><path d="M26 94h80M26 90v8M106 90v8M10 12v64M6 12h8M6 76h8"/><path d="M42 91v6M58 91v6M74 91v6M90 91v6M8 28h4M8 44h4M8 60h4" stroke-width="1.6"/></g>')
grid = ''.join(f'<path d="M{x} 4v92"/>' for x in range(16, 116, 12)) + ''.join(f'<path d="M4 {y}h112"/>' for y in range(16, 96, 12))
A['plan'] = svg(f'<rect x="4" y="4" width="112" height="92" fill="{G}"/><g stroke="#fff" stroke-opacity=".16" stroke-width=".8">{grid}</g>'
                + chair('none','none','none','none','#fff','5 4','translate(15 8) scale(.75)')
                + f'<path stroke="{O}" d="M26 84h68M26 81v6M94 81v6"/>')
A['sign'] = svg(f'<path fill="#fff" d="M24 4h54l18 18v74H24z"/><path d="M78 4v18h18"/>'
                + chair(t='translate(35 18) scale(.4)')
                + f'<path stroke-width="1.6" d="M36 84h48"/><path stroke="{O}" stroke-width="3" d="M38 80c6-16 12-16 9-4s8-14 11-6 5 6 9 0 8 4 14 0"/>')
A['design'] = svg(chair(seat=O, t='translate(-6 4) scale(.8)') +
   f'<g stroke="#fff"><rect x="88" y="10" width="26" height="22" fill="{G}"/><rect x="88" y="38" width="26" height="22" fill="{O}"/><rect x="88" y="66" width="26" height="22" fill="#b9a98f"/></g>'
   f'<rect stroke="{O}" x="84.5" y="34.5" width="33" height="29"/>')
A['build'] = svg('<path d="M24 80v9M96 80v9"/><path d="M30 54V27a13 13 0 0 1 13-13h34a13 13 0 0 1 13 13v27M45 14v38M60 14v38M75 14v38M30 32h60"/>'
   f'<rect x="30" y="66" width="60" height="14" fill="{G}"/><rect x="30" y="51" width="60" height="16" rx="5" stroke="{O}" stroke-dasharray="5 4"/>'
   f'<rect x="14" y="41" width="18" height="39" rx="8" fill="{G}"/><rect x="88" y="41" width="18" height="39" rx="8"/>')
A['launch'] = svg(chair(**full) + f'<path d="M4 95h112"/><circle cx="100" cy="20" r="15" fill="#fff" stroke="{O}"/><path stroke="{O}" stroke-width="3.4" d="M93 20l5 6 9-11"/>')
A['support'] = svg(chair(**full, t='translate(18 14) scale(.7)') +
   f'<g stroke="{O}" stroke-width="3"><path d="M10 56A50 46 0 0 1 100 22M110 46A50 46 0 0 1 22 80"/><path d="M101 9v14H87M20 93V79h14"/></g>')

def icon(b): return svg(b, '0 0 48 48', 'ico')
I = dict(
 enquiry=icon('<path d="M6 8h36v24H22l-9 8v-8H6z"/><path d="M14 17h20M14 24h12"/>'),
 quote=icon('<path d="M10 5h28v38H10z"/><path d="M17 14h14M17 21h14"/><path stroke="#e24b2b" d="M18 29h12M18 33h12M18 29h4c7 0 7 8 0 8h-3l8 4"/>'),
 confirm=icon('<path d="M10 5h28v38H10z"/><path d="M17 14h14M17 21h14"/><path stroke="#e24b2b" stroke-width="3" d="M17 32l5 5 10-11"/>'),
 material=icon('<ellipse cx="11" cy="16" rx="5" ry="8"/><path d="M11 8h26c7 0 7 16 0 16H11"/><circle cx="11" cy="16" r="1.4"/><path stroke="#e24b2b" d="M6 32h36v8H6z"/>'),
 make=icon('<path d="M8 42l20-22"/><path d="M20 12l8-6 14 13-6 7z"/>'),
 check=icon('<circle cx="21" cy="21" r="14"/><path d="M31 31l11 11"/><path stroke="#e24b2b" stroke-width="3" d="M14 21l5 5 9-10"/>'),
 deliver=icon('<path d="M3 11h26v23H3zM29 19h9l7 8v7H29z"/><circle fill="#fff" stroke="#e24b2b" cx="12" cy="36" r="5"/><circle fill="#fff" stroke="#e24b2b" cx="36" cy="36" r="5"/>'),
 service=icon('<path d="M24 4l17 6v13c0 11-8 17-17 21C15 40 7 34 7 23V10z"/><path stroke="#e24b2b" stroke-width="3" d="M16 23l6 6 11-12"/>'))

def page(n, title, body, lead=''):
    l = f'<p class="lead">{lead}</p>' if lead else ''
    return f'''<section class="page"><header><h2>{title}</h2>{l}</header><main>{body}</main>
<footer><span class="lg">{logo}</span><span>Prepared for Homework</span><span>{n}</span></footer></section>'''

# 1 cover
cover_art = f'''<svg class="cart" viewBox="0 0 400 520"><rect width="400" height="520" fill="{L}"/>
<path fill="{G}" d="M90 360V180a110 110 0 0 1 220 0v180z"/>

<path fill="{G}" d="M40 400V270a35 35 0 0 1 70 0v80h180v-80a35 35 0 0 1 70 0v130z"/>
<path fill="{O}" d="M110 350v-35a35 35 0 0 1 35-35h110a35 35 0 0 1 35 35v35z"/>
<path fill="{K}" d="M60 400h22l-6 50h-10zM318 400h22l-6 50h-10z"/><rect y="450" width="400" height="3" fill="{K}"/></svg>'''
p1 = f'''<section class="page cover"><div class="ct"><span class="biglogo">{logo}</span>
<div><h1>Software,<br>made to order<i>.</i></h1><p>How we go from today’s conversation to a system your team uses every day.</p></div>
<div class="cf">Prepared for Homework</div></div>{cover_art}</section>'''

# 2 journey
def step(k, n, name, text, like, cls=''):
    num = f'<b class="n">{n}</b>' if n else ''
    return f'<li class="{cls}"><div class="pic">{A[k]}</div><h3>{num}{name}</h3><p>{text}</p><p class="like">{like}</p></li>'
p2 = page(2, 'The whole journey, in seven steps', f'''
<div class="band"><h4>Consultation</h4><ol class="row">
{step('listen',1,'Listen','You tell us how the business runs and what slows it down.','The customer describes the sofa','here')}
{step('see',2,'See','We follow real orders through the showroom, workshop and office.','Measuring the room')}
{step('plan',3,'Plan','We write down what to build, in what order, with time and cost.','The drawing and the quotation')}
{step('sign','','You approve','Nothing is built until you agree to the written plan.','The customer signs the specification','gate')}
</ol></div>
<div class="band"><h4>Development</h4><ol class="row">
{step('design',4,'Design','You click through the screens before we build them.','Choosing fabric and polish')}
{step('build',5,'Build','We build in small parts and show you working software every week.','Frame, joinery, upholstery')}
{step('launch',6,'Launch','We move your data, train your team and go live step by step.','Delivery and installation')}
{step('support',7,'Support','We stay after launch to fix, help and improve.','Warranty and service')}
</ol></div>''', 'It works like a made-to-order sofa. The orange lines show the matching furniture step.')

# 3 consultation
d_notes = svg(f'<path fill="#fff" d="M10 6h100v88H10z"/><path d="M22 22h50M22 36h76M22 50h62M22 64h76M22 78h40"/><path stroke="{O}" stroke-width="3" d="M66 55c8-3 16-3 22 0M80 78l6 6 14-15"/>')
d_map = svg(f'<path d="M34 24h16M78 24h14M100 34v28M86 74H70M42 74H28" /><g fill="#fff"><rect x="4" y="13" width="30" height="22"/><rect x="50" y="13" width="28" height="22"/><rect x="88" y="13" width="28" height="22"/><rect x="86" y="62" width="30" height="24"/><rect x="4" y="62" width="26" height="24"/></g><rect x="42" y="62" width="30" height="24" fill="{O}" stroke="{O}"/><path stroke="#fff" stroke-width="3.4" d="M57 67v8M57 81v.1"/>')
d_plan = svg(f'<path fill="#fff" d="M10 6h100v88H10z"/><path d="M22 20h40"/><g stroke="none"><rect x="22" y="32" width="34" height="9" fill="{G}"/><rect x="42" y="47" width="36" height="9" fill="{G}"/><rect x="64" y="62" width="34" height="9" fill="{G}"/></g><path stroke="{O}" stroke-width="3" d="M70 84h28"/>')
def col(n, name, q, pic, get, do, need):
    li = lambda xs: ''.join(f'<li>{x}</li>' for x in xs)
    return f'''<div class="col"><h3><b class="n">{n}</b>{name}</h3><p class="q">{q}</p>
<h5>What we do</h5><ul>{li(do)}</ul><h5>What we need from you</h5><ul>{li(need)}</ul>
<div class="get">{pic}<div><h5>You receive</h5><p>{get}</p></div></div></div>'''
p3 = page(3, 'Consultation: understand first, then plan', f'''<div class="cols">
{col(1,'Listen','How does Homework work today?',d_notes,'Our notes, for you to correct',['Talk with owners and team leads','Ask about good orders and bad ones'],['An open conversation','Your biggest problem, in your words'])}
{col(2,'See','Where do orders wait or go wrong?',d_map,'A map of how work flows now, with problem spots marked',['Follow real orders, start to finish','Sit with the people doing the work'],['A visit to the showroom and workshop','Sample forms, sheets and bills'])}
{col(3,'Plan','What should we build first?',d_plan,'A written plan with scope, stages, time and cost',['Choose what helps most, soonest','Say what to keep, connect or replace'],['One person who can decide','Your budget and important dates'])}
</div><div class="decide"><strong>Then you decide.</strong><span class="opt">Approve the plan</span><span class="opt">Ask for changes</span><span class="opt">Stop here</span></div>''')

# 4 worksheet
st = [('enquiry','Enquiry'),('quote','Quotation'),('confirm','Order and advance'),('material','Materials'),('make','Production'),('check','Quality check'),('deliver','Delivery'),('service','Service')]
rows = ['Who does it?','Where is it written?','What goes wrong?']
p4 = page(4, 'Let’s follow one order together', '<table class="ws"><tr><th></th>' + ''.join(f'<th>{I[k]}<span>{n}</span></th>' for k,n in st) + '</tr>'
 + ''.join(f'<tr><td class="rh">{r}</td>' + '<td></td>'*8 + '</tr>' for r in rows) + '</table>',
 'This is how a furniture order usually moves. Correct it, cross things out, and write on this page.')

# 5 build + launch
import math
def node(a, t, s, f, c='#fff'):
    x, y = 200+118*math.cos(math.radians(a)), 172+118*math.sin(math.radians(a))
    return f'<circle cx="{x:.0f}" cy="{y:.0f}" r="50" fill="{f}" stroke="none"/><text x="{x:.0f}" y="{y-2:.0f}" fill="{c}" class="t1">{t}</text><text x="{x:.0f}" y="{y+17:.0f}" fill="{c}" class="t2">{s}</text>'
def arc(a):
    p = lambda d: (200+118*math.cos(math.radians(d)), 172+118*math.sin(math.radians(d)))
    x1,y1 = p(a+28); x2,y2 = p(a+61)
    return f'<path d="M{x1:.1f} {y1:.1f}A118 118 0 0 1 {x2:.1f} {y2:.1f}" stroke="{K}" stroke-width="3" marker-end="url(#ar)"/>'
loop = f'''<svg class="loop" viewBox="24 0 352 344" fill="none"><defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0l10 5-10 5z" fill="{K}"/></marker></defs>
{''.join(arc(a) for a in (-90,0,90,180))}{node(-90,'Design','the screen',G)}{node(0,'Build','a small part',G)}{node(90,'Show','you try it',O)}{node(180,'Adjust','we improve',G)}
<text x="200" y="168" class="t1" fill="{K}">Every</text><text x="200" y="188" class="t1" fill="{K}">week</text></svg>'''
stairs = ''.join(f'<li style="--h:{h}mm"><b class="n">{i}</b><h3>{t}</h3><p>{x}</p></li>' for i,(h,t,x) in enumerate([
 (47,'Prepare','Clean and move your product, customer and order data.'),(57,'Train','Each team learns only the screens it uses.'),
 (67,'Start small','One location goes live first, and we fix what we find.'),(77,'Go wide','The rest of the business joins once it works well.')],1))
p5 = page(5, 'Development: small parts, shown often', f'''<div class="two"><div><h4>Building</h4>{loop}</div>
<div><h4>Going live</h4><ol class="stairs">{stairs}</ol></div></div>
<div class="chg"><h3>If you change your mind along the way</h3><div><strong>Small change</strong><p>It goes into the next weekly round.</p></div><div><strong>Big change</strong><p>We tell you the extra time and cost first. You decide.</p></div></div>''')

# 6 together
def ul(xs, c=''): return f'<ul class="{c}">' + ''.join(f'<li>{x}</li>' for x in xs) + '</ul>'
p6 = page(6, 'What makes it work', f'''<div class="tog">
<div class="hw"><h3>Homework brings</h3>{ul(['One person who owns the project and can decide','Time with the people who do the work','Real orders, forms and data','Honest feedback at each weekly demo'])}</div>
<div class="ap"><h3>Aprodac brings</h3>{ul(['One team from first conversation to support','Everything agreed in writing, in plain words','Working software to try, not only reports','Training and help after launch'])}</div></div>
<div class="next"><div><h4>Helpful to see today</h4>{ul(['A quotation','An order form','A job card','The stock sheet','A delivery note','The list of late orders'],'box')}</div>
<div><h4>Before we leave</h4><dl><dt>Biggest problem to solve first</dt><dd></dd><dt>Our contact person at Homework</dt><dd></dd><dt>Next visit: date, place, who to meet</dt><dd></dd></dl></div></div>
<p class="contact">Questions after today? <strong>admin@aprodac.com</strong></p>''')

css = '''
@font-face{font-family:J;src:url(fonts/plus-jakarta-sans-latin-wght-normal.woff2);font-weight:200 800}
@page{size:A4 landscape;margin:0}*{box-sizing:border-box;margin:0;padding:0}ul,ol{list-style:none}
body{font:400 10.5pt/1.4 J;color:#1a1a1a;-webkit-print-color-adjust:exact}
.page{width:297mm;height:210mm;padding:12mm 14mm 9mm;display:flex;flex-direction:column;break-after:page;overflow:hidden;position:relative}
.page:last-child{break-after:auto}
header{margin-bottom:5mm}h2{font-size:25pt;line-height:1.1;letter-spacing:-.03em;color:#0f3d36;font-weight:700}
.lead{font-size:12pt;margin-top:2mm;color:#444}main{flex:1;display:flex;flex-direction:column;min-height:0}
footer{display:flex;justify-content:space-between;align-items:center;font-size:9pt;color:#555;padding-top:3mm}
.lg svg{height:5.5mm;display:block}h3{font-size:14pt;line-height:1.2;letter-spacing:-.015em;font-weight:700}
h4{font-size:12pt;font-weight:700;color:#0f3d36}h5{font-size:9.5pt;font-weight:700;color:#0f3d36}
.n{color:#e24b2b;margin-right:2mm}
.cover{flex-direction:row;padding:12mm;gap:12mm}.ct{flex:1;display:flex;flex-direction:column;justify-content:space-between}
.biglogo svg{height:15mm}.cart{height:186mm}h1{font-size:50pt;line-height:1;letter-spacing:-.045em;color:#0f3d36}h1 i{color:#e24b2b;font-style:normal}
.ct p{font-size:16pt;line-height:1.4;margin-top:8mm;max-width:105mm}.cf{font-size:12pt;font-weight:600}
.band{flex:1;border-top:.4mm solid #1a1a1a;padding-top:2.5mm}
.row{display:grid;grid-template-columns:repeat(4,1fr);gap:7mm;margin-top:2mm}.row li{position:relative}
.pic{height:37mm;background:#f1f0ea;display:flex;align-items:center;justify-content:center;margin-bottom:2.5mm}.art{height:30mm;overflow:visible}
.row li:not(:last-child) .pic::after{content:"";position:absolute;right:-5.2mm;top:16.5mm;border:2mm solid transparent;border-left:3.2mm solid #1a1a1a;border-right:0}
.row p{margin-top:1mm}.row .like{color:#b8341a;font-weight:600;font-size:9.5pt}
.here .pic{outline:.8mm solid #e24b2b}.here::before{content:"We are here today";position:absolute;top:-6.6mm;right:-.8mm;background:#e24b2b;color:#fff;font-weight:700;font-size:9.5pt;padding:.8mm 2.5mm}
.gate .pic{background:#fff;outline:.6mm solid #0f3d36;outline-offset:-.6mm}
.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:9mm;flex:1}.col{border-top:.4mm solid #1a1a1a;padding-top:3.5mm;display:flex;flex-direction:column}
.col h3{font-size:18pt}.q{font-size:13pt;margin:1mm 0 1mm}.col>h5{margin-top:6mm;font-size:12pt}.col>ul{font-size:12pt}.col>ul li,.tog li{padding-left:4.5mm;position:relative;margin-top:2mm}
.col>ul li::before,.tog li::before{content:"";position:absolute;left:0;top:1.7mm;width:2mm;height:2mm;background:#e24b2b}
.get{margin-top:auto;background:#f1f0ea;padding:4mm;display:flex;gap:4mm;align-items:center;height:36mm}.get .art{height:26mm;flex:none}.get p{font-size:11pt;font-weight:600;line-height:1.3;margin-top:1mm}
.decide{margin-top:6mm;background:#0f3d36;color:#fff;display:flex;align-items:center;gap:5mm;padding:4.5mm 6mm;font-size:12pt}.decide strong{font-size:16pt;margin-right:auto}.opt{border:.35mm solid #fff;padding:1.6mm 5mm;font-weight:600}
.ws{width:100%;flex:1;border-collapse:collapse;table-layout:fixed}.ws tr:first-child{height:29mm}
.ws th{vertical-align:top;font-size:10pt;line-height:1.2;padding:0 1mm}.ws th:first-child{width:25mm}.ico{height:13mm;display:block;margin:0 auto 2mm}.ws th span{display:block}
.ws td{border:.3mm solid #8d8f89}.ws .rh{border-left:0;font-weight:700;color:#0f3d36;font-size:11pt;line-height:1.25;padding-right:2mm}
.two{display:grid;grid-template-columns:100mm 1fr;gap:12mm;flex:1}.two>div{border-top:.4mm solid #1a1a1a;padding-top:3mm;display:flex;flex-direction:column}
.loop{height:103mm;margin:auto}.loop text{text-anchor:middle;font-family:J}.t1{font-size:17px;font-weight:700}.t2{font-size:12.5px;font-weight:500}
.stairs{display:grid;grid-template-columns:repeat(4,1fr);gap:2.5mm;align-items:end;margin-top:auto}.stairs li{height:calc(var(--h) + 12mm);background:#f1f0ea;border-top:1.6mm solid #0f3d36;padding:3mm}.stairs li:last-child{border-color:#e24b2b}.stairs .n{font-size:20pt;line-height:1}.stairs p{margin-top:1.5mm}
.chg{margin-top:6mm;border:.4mm solid #0f3d36;padding:4mm 6mm;display:grid;grid-template-columns:72mm 1fr 1fr;gap:8mm;align-items:center}
.tog{display:grid;grid-template-columns:1fr 1fr;gap:9mm}.tog>div{padding:5mm 6mm}.hw{background:#f1f0ea}.ap{background:#0f3d36;color:#fff}.tog h3{font-size:16pt;margin-bottom:2.5mm}.tog li{font-size:11.5pt}.tog li::before{top:2mm}
.next{display:grid;grid-template-columns:75mm 1fr;gap:12mm;margin-top:7mm;flex:1}.next>div{border-top:.4mm solid #1a1a1a;padding-top:3mm}
.box li{padding-left:7mm;position:relative;font-size:11.5pt;margin-top:4.6mm}.box li::before{content:"";position:absolute;left:0;top:.6mm;width:4mm;height:4mm;border:.35mm solid #1a1a1a}
dt{margin-top:3mm;font-size:10.5pt}dd{height:15mm;border-bottom:.3mm solid #8d8f89}.contact{font-size:11pt;margin-top:3mm}
'''
(here/'handout.html').write_text(f'<!doctype html><html lang="en"><meta charset="utf-8"><title>Software, made to order</title><style>{css}</style><body>{p1}{p2}{p3}{p4}{p5}{p6}</body></html>')
