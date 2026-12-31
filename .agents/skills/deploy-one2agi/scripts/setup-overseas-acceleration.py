#!/usr/bin/env python3
import json
import subprocess
import sys
import time
import urllib.request
import urllib.error

ZONE_ID = "aee34196731e3c2294fb55120c3caf7b"  # faiz-world.com
DOMAIN = "one2agi.com"
FALLBACK_ORIGIN = "clipper-origin.faiz-world.com."

def get_headers(token):
    # Support Global API Key (email:key) or API Token (Bearer)
    if ":" in token and "@" in token:
        email, key = token.split(":", 1)
        return {
            "X-Auth-Email": email.strip(),
            "X-Auth-Key": key.strip(),
            "Content-Type": "application/json"
        }
    return {
        "Authorization": f"Bearer {token.strip()}",
        "Content-Type": "application/json"
    }

def cf_api(method, path, token, payload=None):
    url = f"https://api.cloudflare.com/client/v4{path}"
    headers = get_headers(token)
    data = json.dumps(payload).encode() if payload else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode())

def create_or_get_custom_hostname(token, hostname):
    print(f"[*] 检查/创建 Cloudflare Custom Hostname: {hostname}")
    # 1. 检查是否已存在
    res = cf_api("GET", f"/zones/{ZONE_ID}/custom_hostnames?hostname={hostname}", token)
    if res.get("result"):
        print(f"[+] {hostname} 已在 Cloudflare 中存在")
        return res["result"][0]
    
    # 2. 创建
    payload = {
        "hostname": hostname,
        "ssl": {
            "method": "txt",
            "type": "dv",
            "settings": {
                "min_tls_version": "1.2"
            }
        }
    }
    create_res = cf_api("POST", f"/zones/{ZONE_ID}/custom_hostnames", token, payload)
    print(f"[+] 成功创建 {hostname} 自定义主机名")
    return create_res["result"]

def add_dnspod_record(subdomain, record_type, line, value):
    print(f"[*] 配置 DNSPod: {subdomain}.{DOMAIN} [{record_type}] ({line}) -> {value}")
    # 检查是否已存在相同记录
    list_cmd = [
        "tccli", "dnspod", "DescribeRecordList",
        "--Domain", DOMAIN,
        "--SubDomain", subdomain
    ]
    try:
        proc = subprocess.run(list_cmd, capture_output=True, text=True, check=True)
        data = json.loads(proc.stdout)
        for r in data.get("RecordList", []):
            if r.get("Type") == record_type and r.get("Line") == line:
                if r.get("Value") == value:
                    print(f"[+] 记录已存在且一致: RecordId={r.get('RecordId')}")
                    return r.get("RecordId")
                else:
                    # 更新已有记录
                    print(f"[*] 记录值不同，更新 RecordId={r.get('RecordId')}")
                    mod_cmd = [
                        "tccli", "dnspod", "ModifyRecord",
                        "--Domain", DOMAIN,
                        "--RecordId", str(r.get("RecordId")),
                        "--SubDomain", subdomain,
                        "--RecordType", record_type,
                        "--RecordLine", line,
                        "--Value", value
                    ]
                    subprocess.run(mod_cmd, capture_output=True, text=True, check=True)
                    return r.get("RecordId")
    except Exception as e:
        pass

    # 新建记录
    create_cmd = [
        "tccli", "dnspod", "CreateRecord",
        "--Domain", DOMAIN,
        "--SubDomain", subdomain,
        "--RecordType", record_type,
        "--RecordLine", line,
        "--Value", value
    ]
    res = subprocess.run(create_cmd, capture_output=True, text=True, check=True)
    rec_data = json.loads(res.stdout)
    rec_id = rec_data.get("RecordId")
    print(f"[+] 创建成功: RecordId={rec_id}")
    return rec_id

def clean_subdomain(full_name):
    # e.g. _cf-custom-hostname.way.one2agi.com -> _cf-custom-hostname.way
    suffix = f".{DOMAIN}"
    if full_name.endswith(suffix):
        return full_name[:-len(suffix)]
    return full_name

def setup_hostname(token, target_subdomain):
    full_host = f"{target_subdomain}.{DOMAIN}"
    host_info = create_or_get_custom_hostname(token, full_host)

    # 1. 提取所有权 TXT
    ownership = host_info.get("ownership_verification", {})
    own_name = ownership.get("name")
    own_val = ownership.get("value")
    if own_name and own_val:
        sub = clean_subdomain(own_name)
        add_dnspod_record(sub, "TXT", "默认", own_val)

    # 2. 提取证书 DCV TXT
    ssl_info = host_info.get("ssl", {})
    records = ssl_info.get("validation_records", [])
    for rec in records:
        txt_name = rec.get("txt_name")
        txt_val = rec.get("txt_value")
        if txt_name and txt_val:
            sub = clean_subdomain(txt_name)
            add_dnspod_record(sub, "TXT", "默认", txt_val)

    # 3. 添加境外线路 CNAME 分流
    add_dnspod_record(target_subdomain, "CNAME", "境外", FALLBACK_ORIGIN)
    print(f"[✓] {full_host} 所有 DNS 解析配置完毕！")

def main():
    if len(sys.argv) < 2:
        print("用法: python3 setup-overseas-acceleration.py <CLOUDFLARE_TOKEN_OR_KEY>")
        sys.exit(1)
    token = sys.argv[1]
    for sub in ["way", "www"]:
        setup_hostname(token, sub)

if __name__ == "__main__":
    main()
