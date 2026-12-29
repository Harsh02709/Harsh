"""Rebuild the one-page resume with ReportLab, from the project root."""
import os
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.lib.utils import simpleSplit
fonts = Path(os.environ.get('LIBERATION_SANS_DIR', '/usr/share/fonts/truetype/liberation'))
for n, w in [('r', 'Regular'), ('b', 'Bold')]:
    pdfmetrics.registerFont(TTFont(n, str(fonts / ('LiberationSans-' + w + '.ttf'))))
W, H = A4
c = canvas.Canvas('public/Harsh-Khatri.pdf', pagesize=A4, invariant=True, pageCompression=1)
c.setTitle('Harsh Khatri | Resume')
c.setAuthor('Harsh Khatri')
c.setCreator('Harsh Khatri')
c.setSubject('Software development, systems and games')
L = 29
R = W - L
y = H - 40
gh = 'https://github.com/Harsh02709'
site = 'https://harsh02709.github.io/Harsh/'
email = 'harshhh027@gmail.com'

def width(s, f, z):
    return pdfmetrics.stringWidth(s, f, z)

def put(s, x=L, f='r', z=9.8, url=None, under=False):
    w = width(s, f, z)
    assert x + w <= R + 0.3, (s, x + w)
    c.setFillColorRGB(0.055, 0.055, 0.055)
    c.setFont(f, z)
    c.drawString(x, y, s)
    if url:
        c.linkURL(url, (x, y - 2, x + w, y + z), relative=0, thickness=0)
        if under:
            c.setLineWidth(0.36)
            c.line(x, y - 1.6, x + w, y - 1.6)
    return x + w

def line(s, x=L + 8, z=10.25, leading=12.8):
    global y
    for row in simpleSplit(s, 'r', z, R - x):
        put(row, x, z=z)
        y -= leading

def section(s):
    global y
    y -= 3
    c.setLineWidth(0.72)
    c.line(L, y, R, y)
    y -= 15
    put(s.upper(), f='b', z=11)
    y -= 16.4

def item(s, desc, link=None, label=''):
    global y
    x = put(s, L + 8, 'b', 10.9)
    if link:
        pos = R - width(label, 'r', 9.45)
        assert pos > x + 2
        put(label, pos, 'r', 9.45, link, True)
    y -= 14
    line(desc)
    y -= 6.2
put('Harsh Khatri', L - 1, 'b', 27)
y -= 18
x = put('B.Tech Computer Science & Engineering  |  Jabalpur, India  |  ', z=9.4)
put(email, x, z=9.4, url='mailto:' + email)
y -= 14
x = L
for name, url in [('linkedin.com/in/harshkhatri27', 'https://www.linkedin.com/in/harshkhatri27/'), ('github.com/Harsh02709', gh), ('harsh02709.github.io/Harsh/', site)]:
    if x > L:
        x = put('    |    ', x, z=9.4)
    x = put(name, x, z=9.4, url=url, under=True)
y -= 10
section('Profile')
line('Computer Science undergraduate focused on software development, startups and building products from scratch.')
y -= 3
section('Technical Skills')
for k, v in [('Languages', 'C, C++20, JavaScript (ES6+), TypeScript, SQL, x86-64 assembly'), ('Systems', 'Data structures and algorithms, multithreading, system design, WebAssembly'), ('Frontend', 'HTML5, CSS3, DOM, Bootstrap, React, React Hooks'), ('Backend', 'Node.js, Express.js, Spring Boot, REST APIs, authentication, API integration'), ('Databases', 'PostgreSQL, SQLite'), ('Graphics', 'Three.js, WebGL, GLSL, Unreal Engine, Blender'), ('Tools', 'Git, GitHub, npm, Linux, Bash, QEMU, Playwright, automated testing, CI/CD')]:
    put(k, L + 8, 'b', 9.85)
    line(v, L + 119, 10.1, 14.25)
y -= 2
section('Signature Projects')
item('ZERO: The Mystic Town  —  Independent game', 'Previously known as Intergalacto-1. I designed the levels, built the environments and programmed the gameplay in Unreal Engine. I published the game independently on Steam in July 2024.', 'https://store.steampowered.com/app/2990800/', 'Steam')
item('Emptyness of the Darkness  —  Novel', 'A boy is chosen to become Earth’s prodigy. His guardian is loyal to someone else.', site + '?work=book', 'Novel')
item('YutiOS  —  Operating system', 'Built an x86-64 operating system that boots from a live ISO into eight native apps. The kernel and drivers use C and assembly. The desktop, graphics renderer and filesystem use C++.', gh + '/YutiOS-v2', 'GitHub')
item('CheckIT  —  Release validation', 'Built a C++20 controller that runs the same test plan against two releases. The React dashboard shows API, performance, visual, accessibility and reliability findings behind each release decision.', 'https://harsh02709.github.io/CheckIT/', 'Recorded comparisons')
item('Hollow  —  Interactive portfolio', 'Built a Three.js space explorer with 256 procedural worlds. A worker generates terrain maps in WebAssembly as you fly, keeping only nearby worlds in detail.', site, 'Portfolio')
item('PlanIT  —  In development', 'A project planning tool.', gh + '/PlanIT', 'GitHub')
section('Additional work')
x = put('Browse my ', L + 8)
x = put('project archive', x, url=site + '?play#lab', under=True)
x = put(' on Hollow or see ', x)
x = put('all public repositories on GitHub', x, url=gh + '?tab=repositories', under=True)
put('.', x)
y -= 15
section('Experience & leadership')
item('Team lead  —  Smart India Hackathon 2026', 'Led work on Orvyn, a document distribution and access history prototype, and CareOBrain (formerly Smriti Saathi), a memory game project for older adults living with dementia.')
item('Community & client management', 'Managed a Discord community, coordinated moderation and resolved member issues. Worked directly with international clients to clarify requirements and coordinate delivery.')
section('Education')
put('B.Tech in Computer Science & Engineering', L + 8, 'b', 10.9)
s = 'Expected graduation 2028'
put(s, R - width(s, 'r', 9.8))
print('bottom clearance', y)
assert y > 22
c.showPage()
c.save()
