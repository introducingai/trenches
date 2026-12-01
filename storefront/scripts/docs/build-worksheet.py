from pathlib import Path
from weasyprint import HTML
import fitz
p=Path(__file__).resolve().parents[2] / 'public' / 'papers'
fields=[('collection_edition','Collection and edition'),('ground','Ground and canonical format'),('trait_grammar','Traits and excluded combinations'),('accepted_change','One accepted change and who authorizes it'),('refused_change','One refused change'),('rights_dependencies','Rights, credits and dependencies'),('proof_signoff','Proof files, reviewer and sign-off')]
html='<!doctype html><html lang="en"><meta charset="utf-8"><title>Strata artist worksheet</title><link rel="stylesheet" href="paper.css"><style>h1{font-size:24pt}label{display:block;font-weight:bold;margin-top:10px;font-size:10pt}textarea{appearance:auto;width:100%;height:40px;font:11pt Liberation;background:white;border:1px solid #AAB7DB}p{font-size:10pt}</style><h1>First edition worksheet</h1><p>Complete these fields, save a copy and share it with your existing project contact.</p><form>'
for key,label in fields:html+=f'<label for="{key}">{label}</label><textarea id="{key}" name="{key}" aria-label="{label}"></textarea>'
html+='</form></html>';(p/'artist-worksheet.html').write_text(html)
HTML(filename=str(p/'artist-worksheet.html')).write_pdf(p/'artist-worksheet.pdf',pdf_variant='pdf/ua-1',pdf_forms=True)
d=fitz.open(p/'artist-worksheet.pdf');print('pages',len(d),'fields',[(w.field_name,w.field_label) for page in d for w in page.widgets()])
assert len(d)==1 and sum(len(list(page.widgets())) for page in d)==7
