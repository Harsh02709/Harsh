"""Generate a public, project-focused résumé. Requires ReportLab and Lato."""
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
c.setTitle('Harsh Khatri | Software Developer')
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
github='https://github.com/Harsh02709'
def link(url,name):
    return f'<link href="{url}" color="#AE3F21"><b>{name}</b></link>'
line('SOFTWARE DEVELOPER','BACKEND & FULL-STACK',size=10.2,color=accent)
y-=39
line('Harsh Khatri',size=31)
y-=11
para(link(github,'github.com/Harsh02709')+' &nbsp; · &nbsp; '+link(github+'/Harsh/tree/feature/orbital-portfolio','Portfolio source'))
y-=9
para('Computer science undergraduate focused on C++, backend systems and web applications. Built a real-time 3D portfolio and independently published a survival horror game on Steam.')
band('Engineering projects')
entry('Orbit','C++ / WebAssembly / React / Three.js')
para('Built a browser-based flight simulator with 256 fictional worlds and 16 real destinations. Generated repeatable terrain in C++ compiled to WebAssembly. Used a worker to prepare textures and a bounded cache to limit the number of detailed worlds held in memory. '+link(github+'/Harsh/tree/feature/orbital-portfolio','Source'))
para('Implemented a Canvas rendering path for browsers without WebGL, plus keyboard controls, reduced motion and direct links for destinations and case studies.')
entry('Orvyn','React / TypeScript / Tailwind CSS')
para('Built a document-sharing prototype that connects recipients, document copies and access history through shared React state. Simulated access events let a user follow a document through the workflow without a server. '+link(github+'/Orvyn','Source'))
band('Independent release')
entry('Intergalacto-1','Unreal Engine  ·  16 July 2024')
para('Designed, developed and published a survival horror game on Steam. Built 3D environments and levels, programmed gameplay and handled release. The game is now listed as '+link('https://store.steampowered.com/app/2990800/','ZERO: The Mystic Town')+'.')
band('Technical skills')
para('<b>Core</b> &nbsp; C++, JavaScript, TypeScript, data structures and algorithms')
para('<b>Backend</b> &nbsp; Node.js, Express, REST APIs, PostgreSQL')
para('<b>Frontend</b> &nbsp; React, HTML, CSS, WebAssembly')
para('<b>Graphics and tools</b> &nbsp; Three.js, WebGL, GLSL, Blender, Unreal Engine, Git')
assert y>30, 'Content exceeds page height'
c.save()
