import requests

login_data = {'email': 'admin@qms.com', 'password': 'admin123'}
s = requests.Session()
r = s.post('http://localhost:8000/api/auth/login', json=login_data)
if r.status_code != 200:
    print('Login failed')
    exit()

token = r.json().get('access_token')
s.headers.update({'Authorization': f'Bearer ' + token})

doc_id = 'adf38f9b-45b6-496b-9f6d-589f6d5740a3'
r_del_f = s.delete(f'http://localhost:8000/api/documents/{doc_id}/file')
print('Delete file:', r_del_f.status_code, r_del_f.text)

r_del_d = s.delete(f'http://localhost:8000/api/documents/{doc_id}')
print('Delete document:', r_del_d.status_code, r_del_d.text)
