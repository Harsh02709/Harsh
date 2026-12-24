"""Generate the sample download. Optional dependencies are ReportLab and Lato."""
from pathlib import Path
import os
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.lib.colors import HexColor

folder=Path(os.environ.get('LATO_DIR','/usr/share/fonts/truetype/artifacts/lato'))
for name,face in [('Lato','400Regular'),('LatoBold','700Bold')]:
    pdfmetrics.registerFont(TTFont(name,str(folder/f'Lato_{face}.ttf')))
pdfmetrics.registerFontFamily('Lato',normal='Lato',bold='LatoBold')
w,h=A4
c=Canvas('public/Harsh-Khatri.pdf',pagesize=A4,invariant=1)
c.setTitle('Sample résumé — Harsh Khatri')
ink,muted,accent=map(HexColor,['#172232','#43536B','#AE3F21'])
c.setAuthor('Harsh Khatri')
m=50
y=h-55
def line(text,side='',font='LatoBold',size=11,color=ink):
    c.setFillColor(color)
    c.setFont(font,size)
    c.drawString(m,y,text)
    if side:
        c.setFont('Lato',10.4)
        c.setFillColor(muted)
        c.drawRightString(w-m,y,side)
def band(label):
    global y
    y-=29
    line(label.upper(),size=10.2,color=accent)
    y-=7
    c.setStrokeColor(HexColor('#bac2cf'))
    c.setLineWidth(.55)
    c.line(m,y,w-m,y)
    y-=11
def entry(name,stack):
    global y
    y-=21
    line(name,stack,size=13)
    y-=8
def para(text):
    global y
    p=Paragraph(text,ParagraphStyle('Body',fontName='Lato',fontSize=11.35,leading=16.5,textColor=ink))
    y-=p.wrap(w-2*m,h)[1]
    p.drawOn(c,m,y)
    y-=3
line('SOFTWARE DEVELOPMENT','SAMPLE RÉSUMÉ',size=10.2,color=accent)
y-=39
line('Harsh Khatri',size=31)
y-=11
para('<link href="mailto:harshhh027@gmail.com" color="#AE3F21">harshhh027@gmail.com</link> &nbsp;&nbsp; · &nbsp;&nbsp; <link href="https://github.com/Harsh02709" color="#AE3F21">GitHub</link> &nbsp;&nbsp; · &nbsp;&nbsp; <link href="https://www.linkedin.com/in/harshkhatri27" color="#AE3F21">LinkedIn</link> &nbsp;&nbsp; · &nbsp;&nbsp; Jabalpur, India')
y-=10
para('Computer science undergraduate interested in C++, algorithms and backend development. I enjoy taking a project from an early prototype through to a release that people can use.')
band('Selected projects')
entry('Orbit', 'C++ / WebAssembly / React / Three.js')
para('Built an interactive portfolio with a searchable catalogue of 272 worlds. Used C++ compiled to WebAssembly for terrain generation, and a second renderer to keep the planets interactive on devices without WebGL. <link href="https://github.com/Harsh02709/Harsh" color="#AE3F21"><b>Source repository</b></link>')
entry('Intergalacto-1', 'Unreal Engine  ·  July 2024')
para('Developed and published an independent survival horror game on Steam. Designed levels and gameplay systems, built 3D environments and managed the release. <link href="https://store.steampowered.com/app/2990800/Intergalacto1/" color="#AE3F21"><b>Steam page</b></link>')
entry('Multiverse', 'Procedural simulation in Orbit')
para('Created a system of 256 fictional worlds. Each seed defines surface features and a landing environment. The flight controller loads nearby destinations as the viewer moves.')
band('Technical focus')
para('<b>Programming</b> &nbsp; C++, JavaScript, HTML, CSS')
para('<b>Web development</b> &nbsp; React, Node.js, Express, REST APIs, PostgreSQL')
para('<b>Tools</b> &nbsp; Git, Blender, Unreal Engine')
band('Leadership')
para('Managed a community of more than 10,000 members and coordinated projects with international clients.')
band('Education')
entry('Gyan Ganga Institute of Technology and Sciences', 'Expected 2028')
para('B.Tech in Computer Science and Engineering  ·  Jabalpur, India')
assert y>35, 'Shorten the sample before exporting'
c.save()

