import json, subprocess, html
from pathlib import Path
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT

root=Path(__file__).resolve().parents[1]
styles=getSampleStyleSheet()
for name in ['Normal','BodyText']:
 styles[name].fontSize=10
 styles[name].leading=15
 styles[name].spaceAfter=9
for name in ['Title','Heading1','Heading2','Heading3']:
 styles[name].textColor=colors.HexColor('#171569')
 styles[name].spaceBefore=16
 styles[name].spaceAfter=9

def inline(xs):
 out=''
 for x in xs:
  t,c=x['t'],x.get('c')
  if t=='Str':out+=html.escape(c)
  elif t in ['Space','SoftBreak','LineBreak']:out+=' '
  elif t in ['Strong','Emph']:out+=inline(c)
  elif t=='Code':out+=html.escape(c[1])
  elif t=='Link':
   dest=c[2][0]
   if dest.startswith('./'):dest='https://strata-market.z3c4.chatgpt.site/papers/'+dest[2:]
   if dest.startswith('../'):dest='https://strata-market.z3c4.chatgpt.site/'+dest[3:]
   out+='<link href="'+html.escape(dest,quote=True)+'" color="#263c9e">'+inline(c[1])+'</link>'
 return out
def blocks(xs):
 out=[]
 for x in xs:
  t,c=x['t'],x.get('c')
  if t=='Header':out.append(Paragraph(inline(c[2]),styles['Title' if c[0]==1 else 'Heading2']))
  elif t in ['Para','Plain']:out.append(Paragraph(inline(c),styles['BodyText']))
  elif t=='BulletList':
   for b in c:out+=blocks(b)
  elif t=='Table':
   rows=c[3][1]+[r for body in c[4] for r in body[3]]
   data=[[blocks(cell[4]) for cell in row[1]] for row in rows]
   table=Table(data,colWidths=[105,155,225],repeatRows=1,hAlign='LEFT')
   table.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e6e8f1')),('LINEBELOW',(0,0),(-1,-1),.4,colors.HexColor('#c4c9dd')),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8)]))
   out.append(table)
 return out
def footer(c,d):
 c.setFillColor(colors.HexColor('#535c79'));c.setFont('Helvetica',9)
 c.drawString(48,28,'The Trenches by Mr G / Discussion draft / 1 December 2026')
 c.drawRightString(547,28,str(d.page))
for name in ['trenches','marketplace-roadmap']:
 src=root/'public/papers'/f'{name}.md'
 ast=json.loads(subprocess.check_output(['pandoc',str(src),'-t','json']))
 web=subprocess.check_output(['pandoc',str(src),'-t','html']).decode()
 web=web.replace('href="./strata.pdf"','href="./papers/strata.pdf"').replace('href="../','href="./')
 web='<p><a href="./papers/'+name+'.pdf">Download PDF</a> / <a href="./papers/'+name+'.md">Markdown source</a></p>'+web
 (root/'public/papers'/f'{name}.html').write_text(web)
 SimpleDocTemplate(str(root/'public/papers'/f'{name}.pdf'),pagesize=(595,842),leftMargin=48,rightMargin=48,topMargin=40,bottomMargin=48,title=name+' / The Trenches',author='Mr G').build(blocks(ast['blocks']),onFirstPage=footer,onLaterPages=footer)
