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
L = 34
R = W - L
y = H - 52
gh = 'https://github.com/Harsh02709'
site = 'https://harsh02709.github.io/Harsh/'
email = 'harshhh027@gmail.com'

def width(s, f, z):
    return pdfmetrics.stringWidth(s, f, z)

def put(s, x=L, f='r', z=9.8, url=None, under=False):
    w = width(s, f, z)
    assert x + w <= R + 0.3, (s, x + w)
    c.setFillGray(0)
    c.setFont(f, z)
    c.drawString(x, y, s)
    if url:
        c.linkURL(url, (x, y - 2, x + w, y + z), relative=0, thickness=0)
        if under:
            c.setLineWidth(0.36)
            c.line(x, y - 1.6, x + w, y - 1.6)
    return x + w


def line(s, x=L, z=10.8, leading=14.8):
    global y
    for row in simpleSplit(s, 'r', z, R - x):
        put(row, x, z=z)
        y -= leading


def section(s):
    global y
    y -= 13
    end = put(s.upper(), f='b', z=11.3)
    c.setLineWidth(0.8)
    c.line(end + 10, y + 3.3, R, y + 3.3)
    y -= 24


def item(name, stack, body, label, link):
    global y
    end = put(name, f='b', z=12.25)
    end = put('   /   ' + stack, end, 'r', 9.6)
    pos = R - width(label, 'r', 9.65)
    assert pos > end + 8
    put(label, pos, 'r', 9.65, link, True)
    y -= 17.2
    line(body)
    y -= 12


put('Harsh Khatri', L - 1, 'b', 28)
put(email, R - width(email, 'r', 10.8), z=10.8, url='mailto:' + email, under=True)
y -= 20
put('B.Tech in Computer Science & Engineering     /     Jabalpur, India     /     Expected graduation 2028', z=10.7)
y -= 17
x = L
for name, url in [('linkedin.com/in/harshkhatri27', 'https://www.linkedin.com/in/harshkhatri27/'),
                  ('github.com/Harsh02709', gh), ('harsh02709.github.io/Harsh/', site)]:
    if x > L:
        x = put('      /      ', x, z=10)
    x = put(name, x, z=10, url=url, under=True)
y -= 20

section('Selected projects')
item('ZERO: The Mystic Town', 'Survival horror game · Unreal Engine',
     'Designed the levels, built the 3D environments and programmed the stealth mechanics. Published the game independently on Steam in July 2024 under its former title, Intergalacto-1.',
     'Steam', 'https://store.steampowered.com/app/2990800/')
item('Emptyness of the Darkness', 'Novel in progress',
     'Writing a novel set in a world where every planet chooses a single prodigy. On Earth, a boy must rely on a guardian whose loyalty belongs to someone else.',
     'Story', site + '?work=book')
item('YutiOS', 'Operating system · C, C++, x86-64 assembly',
     'Built a bootable operating system with eight desktop apps. Wrote the kernel and drivers in C and assembly, then built a C++ window manager, renderer and searchable in-memory filesystem.',
     'Code and ISO', gh + '/YutiOS-v2')
item('CheckIT', 'Release validation · C++20, SQLite, React',
     'Built a controller to compare two builds from ZIP files or GitHub. It checks API compatibility, speed, visual changes, accessibility and reliability. The dashboard shows the evidence behind each release decision.',
     'Recorded runs', 'https://harsh02709.github.io/CheckIT/')
item('Hollow', 'Interactive portfolio · Three.js, WebGL, WebAssembly',
     'Built a space explorer with 16 real destinations and 256 procedural worlds. A worker generates detailed terrain as the player approaches. A six-system cache limits memory use during flight.',
     'Explore', site)
item('PlanIT', 'Project planning · In development',
     'Developing a tool for planning projects and organizing work.',
     'Project', site + '?work=planit')

section('Technical skills')
for category, skills in [
    ('Languages', 'C, C++20, JavaScript (ES6+), TypeScript, SQL, x86-64 assembly'),
    ('Systems', 'Data structures and algorithms, multithreading, system design, WebAssembly'),
    ('Frontend', 'HTML5, CSS3, DOM, Bootstrap, React, React Hooks'),
    ('Backend', 'Node.js, Express, Spring Boot, REST APIs, authentication, PostgreSQL, SQLite'),
    ('Graphics', 'Three.js, WebGL, GLSL, Unreal Engine, Blender'),
    ('Tools and testing', 'Git, GitHub, npm, Linux, Bash, QEMU, Playwright, automated testing, CI/CD')
]:
    put(category, f='b', z=10.2)
    line(skills, L + 108, 10.35, 16.5)

y -= 6
section('Experience and leadership')
item('Team lead', 'Smart India Hackathon 2026',
     'Led the teams behind Orvyn, a prototype for tracing document copies to individual recipients, and CareOBrain, a collection of memory games for older adults living with dementia.',
     'Project archive', site + '?play#lab')
put('Community and client management', f='b', z=11.9)
y -= 17.2
line('Managed a Discord community of over 10,000 members and coordinated moderation and issue resolution. Worked directly with more than 50 international clients to clarify requirements and coordinate delivery.')
y -= 5
c.setLineWidth(0.7)
c.line(L, y, R, y)
y -= 17
put('All projects on GitHub', f='b', z=10.5, url=gh + '?tab=repositories', under=True)
put('github.com/Harsh02709?tab=repositories', R - width('github.com/Harsh02709?tab=repositories', 'r', 10), z=10,
    url=gh + '?tab=repositories')
print('bottom clearance', y)
assert y > 22
c.showPage()
c.save()
