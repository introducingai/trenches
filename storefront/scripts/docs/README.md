# Documentation build
Markdown and HTML reading copies live in public/papers. Regenerate HTML with Pandoc using paper.css, lang=en and a descriptive document title. The CSS hides the redundant Pandoc title block.

Generate the three document PDFs with WeasyPrint using pdf_variant="pdf/ua-1". Run build-worksheet.py for seven interactive fields. The build uses Liberation fonts with the included licence. Check tags, language, field names, font embedding, layout and public link targets after changes. The export requests PDF/UA tagging. Formal PDF/UA and assistive-technology validation remain separate checks.
