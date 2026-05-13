import requests

login_data = {'email': 'admin@qms.com', 'password': 'admin123'}
s = requests.Session()
r = s.post('http://localhost:8000/api/auth/login', json=login_data)
if r.status_code != 200:
    print('Login failed')
    exit()

token = r.json().get('access_token')
s.headers.update({'Authorization': f'Bearer ' + token})

r_docs = s.get('http://localhost:8000/api/documents')
docs = r_docs.json()
print(f'Found {len(docs)} documents.')
for d in docs:
    print(f"ID: {d.get('id')} - Name: {d.get('titulo')} - File: {d.get('archivo_url')} - status: {d.get('status')}")
