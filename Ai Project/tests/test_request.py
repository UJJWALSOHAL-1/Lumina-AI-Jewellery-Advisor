import requests, json
try:
    res = requests.post("http://127.0.0.1:5500/api/chat", json={"message": "hello", "history": []})
    print(res.status_code)
    print(res.text)
except Exception as e:
    print(e)
