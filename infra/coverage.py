"""Check RNF08 using only the reports created by this run."""
from pathlib import Path
from xml.etree import ElementTree

report = ElementTree.parse('backend/build/reports/jacoco/test/jacocoTestReport.xml')
lines = report.find("./counter[@type='LINE']")
covered = int(lines.attrib['covered'])
total = covered + int(lines.attrib['missed'])
records = Path('frontend/coverage/driveflow-web/lcov.info').read_text().split('end_of_record')
booking, = [record for record in records if 'app/booking.ts' in record.replace('\\', '/')]
functions = dict(line.split(':', 1) for line in booking.splitlines() if ':' in line)
hit, count = int(functions['FNH']), int(functions['FNF'])
print(f'Java lines: {covered}/{total}. Angular booking functions: {hit}/{count}.')
if not total or not count or covered / total < .8 or hit / count < .8:
    raise SystemExit('RNF08: cobertura insuficiente')

