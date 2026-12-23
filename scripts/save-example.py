# Saves the studies the example shows, trimmed to the fields the page prints.
import json, sys, urllib.request, datetime
URL = ('https://clinicaltrials.gov/api/v2/studies?query.cond=migraine&query.locn=Italy'
       '&filter.overallStatus=RECRUITING&pageSize=12&countTotal=true')
data = json.load(urllib.request.urlopen(URL))
KEEP = ['identificationModule', 'statusModule', 'descriptionModule', 'designModule', 'armsInterventionsModule',
        'outcomesModule', 'eligibilityModule', 'contactsLocationsModule', 'sponsorCollaboratorsModule']
out = []
for study in data['studies']:
    p = {k: v for k, v in study['protocolSection'].items() if k in KEEP}
    loc = p.get('contactsLocationsModule', {})
    # The example shows one public call centre. Named people stay out of the saved copy.
    central = [c for c in loc.get('centralContacts', []) if 'Call Center' in c.get('name', '')]
    p['contactsLocationsModule'] = {
        'centralContacts': central[:1],
        'locations': [{k: l.get(k, '') for k in ('facility', 'city', 'state', 'country', 'status')}
                      for l in loc.get('locations', []) if l.get('country') == 'Italy']}
    p['statusModule'] = {'lastUpdatePostDateStruct': p['statusModule']['lastUpdatePostDateStruct']}
    p['descriptionModule'] = {'briefSummary': p['descriptionModule'].get('briefSummary', '')}
    p['outcomesModule'] = {'primaryOutcomes': [{'measure': o['measure']} for o in p.get('outcomesModule', {}).get('primaryOutcomes', [])]}
    p['sponsorCollaboratorsModule'] = {'leadSponsor': p['sponsorCollaboratorsModule']['leadSponsor']}
    ids = p['identificationModule']
    p['identificationModule'] = {k: ids[k] for k in ('nctId', 'briefTitle', 'officialTitle') if k in ids}
    p['conditionsModule'] = {'conditions': study['protocolSection'].get('conditionsModule', {}).get('conditions', [])}
    terms = study.get('derivedSection', {}).get('interventionBrowseModule', {}).get('meshes', [])
    out.append({'protocolSection': p,
                'derivedSection': {'interventionBrowseModule': {'meshes': [{'term': m['term']} for m in terms]}}})
json.dump({'savedOn': datetime.date.today().isoformat(), 'query': {'condition': 'Migraine', 'place': 'Italy'},
           'total': data['totalCount'], 'studies': out}, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
print(data['totalCount'], [s['protocolSection']['identificationModule']['nctId'] for s in out])
