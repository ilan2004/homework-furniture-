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

A['demo'] = svg(f'<rect x="6" y="6" width="108" height="72" rx="4" fill="#fff"/><path d="M60 78v14M40 93h40M6 18h108"/><g stroke="{O}"><path d="M12 12h.1M19 12h.1M26 12h.1"/></g>' + chair(seat=O, t='translate(30 21) scale(.5)'))
person = lambda x, c: f'<circle cx="{x}" cy="42" r="8" fill="{c}" stroke="none"/><path d="M{x-14} 80V70a14 14 0 0 1 28 0v10z" fill="{c}" stroke="none"/>'
A['train'] = svg(person(12, O) + person(88, G) + person(114, G) + chair(seat=O, t='translate(27 40) scale(.42)') + f'<path stroke="{O}" d="M22 30c10-14 44-16 58-2M80 18v10H70"/>')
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
<div><h1>Software,<br>made to order<i>.</i></h1><p>Built in phases, starting with what your team can use soonest.</p></div>
<div class="cf">Prepared for Homework<br>Consultation day 1, 31 December 2026</div></div>{cover_art}</section>'''

# 2 journey
def step(k, n, name, text, like, cls=''):
    num = f'<b class="n">{n}</b>' if n else ''
    return f'<li class="{cls}"><div class="pic">{A[k]}</div><h3>{num}{name}</h3><p>{text}</p><p class="like">{like}</p></li>'
p2 = page(2, 'The whole journey', f'''
<div class="band"><h4>Consultation: three rounds</h4><ol class="row">
{step('listen',1,'Listen','You tell us how the business runs and what slows it down.','The customer describes the sofa','here')}
{step('see',2,'See','We follow real orders and show you the first mock-ups.','Measuring the room')}
{step('plan',3,'Plan','We agree the mock-ups, the modules, their order and the price.','The drawing and the quotation')}
{step('sign','','You approve','Building starts only after you agree to the mock-ups and plan.','The customer signs the specification','gate')}
</ol></div>
<div class="band"><h4>Development: repeated for each phase</h4><ol class="row">
{step('build',4,'Build','We build only the modules planned for this phase.','Frame, joinery, upholstery')}
{step('demo',5,'Demo','We come to you and show it working. You tell us what to change.','Checking the piece before delivery')}
{step('train',6,'Train','Your team learns it by doing their own work on it.','Showing how to use and care for it')}
{step('launch',7,'Use','Your team starts using it. Then we begin the next phase.','Delivery and installation')}
</ol></div>''', 'It works like made-to-order furniture. The orange lines show the matching furniture step.')

# 3 consultation
d_notes = svg(f'<path fill="#fff" d="M10 6h100v88H10z"/><path d="M22 22h50M22 36h76M22 50h62M22 64h76M22 78h40"/><path stroke="{O}" stroke-width="3" d="M66 55c8-3 16-3 22 0M80 78l6 6 14-15"/>')
d_map = svg(f'<path d="M34 24h16M78 24h14M100 34v28M86 74H70M42 74H28" /><g fill="#fff"><rect x="4" y="13" width="30" height="22"/><rect x="50" y="13" width="28" height="22"/><rect x="88" y="13" width="28" height="22"/><rect x="86" y="62" width="30" height="24"/><rect x="4" y="62" width="26" height="24"/></g><rect x="42" y="62" width="30" height="24" fill="{O}" stroke="{O}"/><path stroke="#fff" stroke-width="3.4" d="M57 67v8M57 81v.1"/>')
d_plan = svg(f'<path fill="#fff" d="M10 6h100v88H10z"/><path d="M22 20h40"/><g stroke="none"><rect x="22" y="32" width="34" height="9" fill="{G}"/><rect x="42" y="47" width="36" height="9" fill="{G}"/><rect x="64" y="62" width="34" height="9" fill="{G}"/></g><path stroke="{O}" stroke-width="3" d="M70 84h28"/>')
def col(n, name, when, q, pic, get, do, need):
    li = lambda xs: ''.join(f'<li>{x}</li>' for x in xs)
    return f'''<div class="col"><h3><b class="n">{n}</b>{name}<span class="when">{when}</span></h3><p class="q">{q}</p>
<h5>What we do</h5><ul>{li(do)}</ul><h5>What we need from you</h5><ul>{li(need)}</ul>
<div class="get">{pic}<div><h5>You receive</h5><p>{get}</p></div></div></div>'''
p3 = page(3, 'Consultation: three rounds to get the details right', f'''<div class="cols">
{col(1,'Listen','Today, 31 December','How does Homework work today?',d_notes,'Our notes, for you to correct',['Learn the core of the business','Ask about good orders and bad ones'],['An open conversation','Your biggest problem, in your words'])}
{col(2,'See','Second visit','Where do orders wait or go wrong?',d_map,'A map of how work flows now, with problem spots marked',['Follow real orders, start to finish','Sit with the people doing the work'],['A visit to the showroom and workshop','Sample forms, sheets and bills'])}
{col(3,'Plan','Third visit','What should we build first?',d_plan,'Final mock-ups and a plan with modules, phases, time and cost',['Go through the mock-ups with you','Choose what you can use soonest'],['One person who can decide','Your budget and important dates'])}
</div><div class="between"><h4>Between<br>rounds</h4>
<div>{icon('<rect x="4" y="7" width="40" height="29" rx="2"/><path d="M4 14h40M16 42h16M24 36v6"/><path stroke="#e24b2b" d="M10 20h12v10H10zM28 21h10M28 28h7"/>')}<p><strong>We send you</strong> a list of what is included and mock-ups: pictures of the screens we will build.</p></div>
<div>{icon('<path d="M6 8h36v24H22l-9 8v-8H6z"/><path stroke="#e24b2b" stroke-width="3" d="M15 18v4M21 14v12M27 17v6M33 15v10"/>')}<p><strong>You tell us</strong> what is wrong or missing, by call or WhatsApp voice note. Small details count.</p></div></div>
<div class="decide"><strong>Then you decide. Only after that do we build.</strong><span class="opt">Approve the plan</span><span class="opt">Ask for changes</span><span class="opt">Stop here</span></div>''')

# 4 one order
st = [('enquiry','Enquiry','Where do customers come from, and who follows up?'),('quote','Quotation','Who fixes the price, size, wood, polish and fabric?'),
('confirm','Order and advance','How is the order confirmed, and how much is paid?'),('material','Materials','What is in stock, and what must be bought?'),
('make','Production','Which stage is each piece in, and who has it?'),('check','Quality check','Who checks it, and what happens if it fails?'),
('deliver','Delivery','Who plans it, and is the balance collected?'),('service','Service','How are complaints and warranty handled?')]
p4 = page(4, 'Let’s follow one order together', '<ol class="ord">' + ''.join(f'<li>{I[k]}<h3><b class="n">{i}</b>{n}</h3><p>{q}</p></li>' for i,(k,n,q) in enumerate(st,1))
 + '</ol><div class="foot3"><strong>At every step, we want to know:</strong><span>Who does it?</span><span>Where is it written?</span><span>What goes wrong?</span></div>',
 'This is how a furniture order usually moves. Tell us where yours is different.')

# 5 phases
def room(n, line, fill):
    ghost = 'stroke-dasharray="4 4" stroke-opacity=".45"'
    g = lambda k: '' if n >= k else ghost
    f = lambda c, k: c if n >= k else 'none'
    return (f'<svg class="room" viewBox="0 0 240 92" fill="none" stroke="{line}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 90h232"/>'
      + chair(fill, fill, O, fill, line, '', 'translate(8 1)')
      + f'<g {g(2)}><rect x="134" y="54" width="46" height="7" fill="{f(O,2)}"/><path d="M140 61v28M174 61v28"/></g>'
      + f'<g {g(3)}><path d="M212 36v53M202 89h20"/><path fill="{f(O,3)}" d="M203 10h18l9 26h-36z"/></g></svg>')
def ph(n, t, x, tag, c):
    pic = room(n, '#fff' if n == 1 else G, G if n == 1 else '#fff')
    return f'<li class="{c}"><h3><b class="n">Phase {n}</b></h3><h3>{t}</h3><p>{x}</p>{pic}<span>{tag}</span></li>'
p5 = page(5, 'Built in phases, not all at once', f'''<ol class="ph">
{ph(1,'Most useful, soonest','The modules that are easiest to start and help you most.','Your team starts using it','a')}
{ph(2,'The next modules','Chosen again with you, after your team has used phase 1.','Added to what already works','b')}
{ph(3,'Later modules','Bigger or less urgent parts, only if you still need them.','Added when you are ready','c')}
</ol><div class="core"><h3>The core</h3><p>The few basics every module depends on. We understand these first and build them once, with phase 1.</p></div>
<div class="cyc"><h4>Every phase goes the same way</h4><ol><li>Agree mock-ups and price</li><li>Build</li><li>Demo</li><li>Train</li><li>Use</li></ol></div>
<div class="chg"><div><h3>You pay by module</h3><p>The price follows the modules planned for each phase. You don’t pay on day one for modules planned for later.</p></div><div><h3>If you change your mind</h3><p>Small changes go in as we build. For big ones, we tell you the extra time and cost first, and you decide.</p></div></div>''',
 'Like furnishing a home one room at a time: you live in the first room while we make the next.')

# 6 modules
mods = [('Enquiries and quotations','Every enquiry followed up, every quotation in one place'),('Order tracking','Where each order is, and which ones are late'),('Stock','Materials, finished and display pieces, by location'),
('Purchase and job work','What was bought, what was sent out, what came back'),('Production','The stage of each piece in the workshop'),('Delivery and installation','Date, team, photos and customer signature'),
('Billing and accounts','Advance, balance and GST bills'),('Service and warranty','Complaints, repairs and warranty dates'),('Hotel and builder projects','Large orders, delivered and billed in stages')]
p6 = page(6, 'Which parts do you need first?', '<div class="pick"><div class="cbox"><h3>The core</h3><p>Our first guess at what every module needs.</p><ul>'
 + ''.join(f'<li>{x}</li>' for x in ['Products, with wood, polish, fabric and size','Prices and tax','Customers','Orders','Staff logins, and who can see what']) + '</ul><p class="ask">What is missing here?</p></div>'
 + '<ul class="mg">' + ''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a,b in mods) + '</ul></div>',
 'We don’t need all of these on day one. Tell us which would help you soonest.')

# 7 together
def ul(xs, c=''): return f'<ul class="{c}">' + ''.join(f'<li>{x}</li>' for x in xs) + '</ul>'
p7 = page(7, 'What makes it work', f'''<div class="tog">
<div class="hw"><h3>Homework brings</h3>{ul(['One person who owns the project and can decide','Time with the people who do the work','Real orders, forms and data','Honest feedback at each demo'])}</div>
<div class="ap"><h3>Aprodac brings</h3>{ul(['One team from first conversation to support','Everything agreed in writing, in plain words','Working software to try, not only reports','Training and help after launch'])}</div></div>
<div class="next"><div><h4>Helpful to see today</h4>{ul(['A quotation','An order form','A job card','The stock sheet','A delivery note','The list of late orders'],'plain')}</div>
<div><h4>After today</h4><ol class="after"><li><b class="n">1</b><div><h3>We send our notes</h3><p>You correct anything we understood wrongly.</p></div></li><li><b class="n">2</b><div><h3>We keep talking</h3><p>Small details by call and WhatsApp. We send the list of what is included, and mock-ups.</p></div></li><li><b class="n">3</b><div><h3>We come back for round 2</h3><p>We follow real orders in the showroom and workshop.</p></div></li></ol></div></div>
<p class="contact">Questions after today? <strong>admin@aprodac.com</strong></p>''')

# Private question sheet, A4 portrait, one page
qs = [('The business',[(1,'What do you make yourselves, what goes to job workers, and what do you buy finished?'),(1,'Walk us through your last order that went badly, start to finish.'),(1,'What hurts most: late orders, stock, collecting money, workshop, or profit?'),(1,'If only one thing could work first, what should it be?')]),
('Orders and money',[(0,'How does an order start, and what share comes from showrooms, website and projects?'),(1,'What must every order have: wood, polish, fabric, size? Where is it written?'),(0,'Who sets the price and approves discounts? Do architects get commission?'),(0,'How much advance do you take? Is the balance always collected before delivery?'),(0,'How is the delivery date decided, and who tells the customer if it is late?')]),
('Workshop and stock',[(1,'What stages does a piece go through, and how does the office know where it is?'),(0,'How do you buy and measure timber and fabric? Do you know your wastage?'),(0,'What do you keep in stock: materials, half-finished, display pieces? Who counts it?'),(0,'Are workers paid monthly, daily or per piece?')]),
('Delivery and service',[(0,'Who plans delivery and installation, and what proof do you take?'),(0,'How are complaints, repairs and warranty recorded?')]),
('Systems and company',[(1,'What do you use today: Tally, Excel, WhatsApp, Shopify? What must stay?'),(0,'Which companies and GST numbers are included? Is timber bought from Hillwood?'),(0,'How many orders and pieces a month, and how many people in each team?'),(0,'Who will use the software, on phone or computer, and in which language?'),(0,'Do you need BIS certification for your furniture? Where does it stand?')]),
('Decision',[(1,'Who makes the final decision, and who is our daily contact?'),(0,'What budget range and important dates should we plan for?')])]
c = 0; qh = ''
for t, items in qs:
    qh += f'<h4>{t}</h4><ol>'
    for must, q in items:
        c += 1; qh += f'<li class="{"must" if must else ""}"><b>{c}</b><span>{q}</span></li>'
    qh += '</ol>'
qcss = '''@font-face{font-family:J;src:url(fonts/plus-jakarta-sans-latin-wght-normal.woff2);font-weight:200 800}
@page{size:A4 portrait;margin:0}*{box-sizing:border-box;margin:0;padding:0}ol,ul{list-style:none}
body{font:500 10.5pt/1.25 J;color:#1a1a1a;-webkit-print-color-adjust:exact}.page{width:210mm;height:297mm;padding:9mm 13mm;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
h1{font-size:22pt;line-height:1.1;letter-spacing:-.03em;color:#0f3d36}.sub{margin-top:1mm}.sub b{color:#b8341a}
.bar{background:#0f3d36;color:#fff;padding:2.5mm 4mm}.bar b{display:block;font-size:12pt;margin-bottom:.5mm}
h4{font-size:11pt;color:#0f3d36;border-top:.4mm solid #1a1a1a;padding-top:1mm;margin-top:1.7mm}
li{display:flex;gap:3mm;padding:1.2mm 2mm;margin-top:.4mm}li>b{width:7mm;flex:none;text-align:right}.must{background:#fbe4dd;font-weight:700}.must>b{color:#b8341a}'''
qpage = f'''<section class="page"><div><h1>Questions I must ask</h1><p class="sub">Homework, consultation day 1. <b>Orange = never leave without the answer.</b></p></div>
<div class="bar"><b>Before the first question</b>“May we record this, so we don’t miss anything?” Then check the recorder is running.</div>
<div>{qh}</div>
<div class="bar"><b>Before I leave</b>Say their top three problems back to them. Ask for sample papers: quotation, order form, job card, stock sheet, delivery note, late orders list. Fix the round 2 date and the WhatsApp contact.</div></section>'''
(here/'questions.html').write_text(f'<!doctype html><html lang="en"><meta charset="utf-8"><title>Questions I must ask</title><style>{qcss}</style><body>{qpage}</body></html>')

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
.here .pic{outline:.8mm solid #e24b2b}.here::before{content:"Today";position:absolute;top:0;left:0;background:#e24b2b;color:#fff;font-weight:700;font-size:9.5pt;padding:.8mm 2.5mm}
.gate .pic{background:#fff;outline:.6mm solid #0f3d36;outline-offset:-.6mm}
.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:9mm;flex:1}.col{border-top:.4mm solid #1a1a1a;padding-top:3.5mm;display:flex;flex-direction:column}
.col h3{font-size:18pt}.q{font-size:13pt;margin:1mm 0 1mm}.col>h5{margin-top:4mm;font-size:12pt}.col>ul{font-size:12pt}.col>ul li,.tog li{padding-left:4.5mm;position:relative;margin-top:2mm}
.col>ul li::before,.tog li::before{content:"";position:absolute;left:0;top:1.7mm;width:2mm;height:2mm;background:#e24b2b}
.get{margin-top:auto;background:#f1f0ea;padding:4mm;display:flex;gap:4mm;align-items:center;height:33mm}.get .art{height:26mm;flex:none}.get p{font-size:11pt;font-weight:600;line-height:1.3;margin-top:1mm}
.decide{margin-top:4mm;background:#0f3d36;color:#fff;display:flex;align-items:center;gap:5mm;padding:4.5mm 6mm;font-size:12pt}.decide strong{font-size:15pt;margin-right:auto}.opt{border:.35mm solid #fff;padding:1.6mm 5mm;font-weight:600}
.ws{width:100%;flex:1;border-collapse:collapse;table-layout:fixed}.ws tr:first-child{height:29mm}
.ws th{vertical-align:top;font-size:10pt;line-height:1.2;padding:0 1mm}.ws th:first-child{width:25mm}.ico{height:13mm;display:block;margin:0 auto 2mm}.ws th span{display:block}
.ws td{border:.3mm solid #8d8f89}.ws .rh{border-left:0;font-weight:700;color:#0f3d36;font-size:11pt;line-height:1.25;padding-right:2mm}
.when{float:right;font-size:10.5pt;font-weight:600;letter-spacing:0;color:#444;padding-top:2mm;min-width:32mm;text-align:right}
.between{display:grid;grid-template-columns:24mm 1fr 1fr;gap:6mm;align-items:center;border:.6mm solid #e24b2b;padding:3mm 5mm;margin-top:4mm;font-size:11pt}.between div{display:flex;gap:4mm;align-items:center}.between .ico{height:13mm;margin:0;flex:none}
.ph{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;flex:1}.ph li{padding:5mm;display:flex;flex-direction:column;border:.6mm solid #0f3d36}.ph h3{font-size:15pt}.ph p{font-size:11.5pt;margin-top:2mm}.room{height:23mm;margin:auto 0;align-self:center}.ph span{margin-top:0;font-weight:700;font-size:11pt}
.ph .a{background:#0f3d36;color:#fff}.ph .a .n{color:#fff}.ph .b{background:#e3e9e4}.ph .c{border-style:dashed}
.core{background:#e24b2b;color:#fff;margin-top:3mm;padding:4mm 5mm;display:flex;gap:10mm;align-items:center}.core h3{font-size:18pt;white-space:nowrap}.core p{font-size:12pt;font-weight:600}
.cyc{margin-top:6mm}.cyc ol{display:grid;grid-template-columns:1.7fr 1fr 1fr 1fr 1fr;gap:1mm;margin-top:2mm}.cyc li{background:#ecebe4;font-weight:700;font-size:12pt;padding:3mm 3mm 3mm 9mm;clip-path:polygon(0 0,calc(100% - 5mm) 0,100% 50%,calc(100% - 5mm) 100%,0 100%,5mm 50%)}.cyc li:first-child{clip-path:polygon(0 0,calc(100% - 5mm) 0,100% 50%,calc(100% - 5mm) 100%,0 100%);padding-left:5mm}
.chg{margin-top:6mm;border-top:.4mm solid #1a1a1a;padding-top:3.5mm;display:grid;grid-template-columns:1fr 1fr;gap:10mm}.chg p{font-size:11.5pt;margin-top:1mm}
.pick{display:grid;grid-template-columns:72mm 1fr;gap:9mm;flex:1}.cbox{border:.6mm solid #e24b2b;padding:5mm}.cbox h3{font-size:18pt}.cbox>p{margin-top:1mm}.ln{height:13mm;border-bottom:.3mm solid #8d8f89}
.mods{border-collapse:collapse;width:100%;height:100%;table-layout:fixed}.mods th{text-align:left;font-size:10.5pt;color:#0f3d36;padding-bottom:2mm;height:8mm}.mods th:first-child{width:55mm}.mods th:nth-child(n+2):nth-child(-n+4){width:17mm;text-align:center}.mods th:last-child{padding-left:4mm}.mods td{border-top:.3mm solid #8d8f89;font-size:11.5pt;font-weight:600}.mods tr:last-child td{border-bottom:.3mm solid #8d8f89}.sq{text-align:center}.sq i{display:inline-block;width:5mm;height:5mm;border:.35mm solid #1a1a1a;vertical-align:middle}
.tog{display:grid;grid-template-columns:1fr 1fr;gap:9mm}.tog>div{padding:5mm 6mm}.hw{background:#f1f0ea}.ap{background:#0f3d36;color:#fff}.tog h3{font-size:16pt;margin-bottom:2.5mm}.tog li{font-size:11.5pt}.tog li::before{top:2mm}
.next{display:grid;grid-template-columns:75mm 1fr;gap:12mm;margin-top:7mm;flex:1}.next>div{border-top:.4mm solid #1a1a1a;padding-top:3mm}
.box li{padding-left:7mm;position:relative;font-size:11.5pt;margin-top:4.6mm}.box li::before{content:"";position:absolute;left:0;top:.6mm;width:4mm;height:4mm;border:.35mm solid #1a1a1a}
dt{margin-top:3mm;font-size:10.5pt}dd{height:15mm;border-bottom:.3mm solid #8d8f89}.plain li{font-size:12.5pt;margin-top:3.6mm;padding-left:5mm;position:relative}.plain li::before{content:"";position:absolute;left:0;top:2mm;width:2mm;height:2mm;background:#e24b2b}
.after li{display:flex;gap:4mm;margin-top:4.5mm}.after .n{font-size:22pt;line-height:1;width:8mm}.after p{font-size:11.5pt;margin-top:.8mm}
.ord{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm;flex:1}.ord li{background:#f1f0ea;padding:5mm}.ord .ico{height:19mm;margin:1mm 0 4mm}.ord p{font-size:12pt;margin-top:1.5mm}
.foot3{margin-top:5mm;background:#0f3d36;color:#fff;display:flex;gap:9mm;padding:5mm 6mm;font-size:13pt;font-weight:600}.foot3 strong{margin-right:auto}
.cbox ul li{font-size:12.5pt;font-weight:600;border-top:.3mm solid #8d8f89;padding:3mm 0}.cbox ul{margin-top:4mm}.cbox{display:flex;flex-direction:column}.cbox .ask{margin-top:auto;font-size:13pt;font-weight:700;color:#b8341a}
.mg{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}.mg li{border:.4mm solid #0f3d36;border-top-width:1.6mm;padding:4mm}.mg p{font-size:11.5pt;margin-top:2mm}
.contact{font-size:11pt;margin-top:3mm}
'''
(here/'handout.html').write_text(f'<!doctype html><html lang="en"><meta charset="utf-8"><title>Software, made to order</title><style>{css}</style><body>{p1}{p2}{p3}{p4}{p5}{p6}{p7}</body></html>')
