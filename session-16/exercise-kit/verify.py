#!/usr/bin/env python3
"""Local HTTP smoke tests for Sessions 16.1–16.3. No tokens are printed."""
import argparse, base64, json, os, sys, urllib.request, urllib.error, urllib.parse, uuid

parser=argparse.ArgumentParser()
parser.add_argument("stage",choices=["16.1","16.2","16.3"])
args=parser.parse_args()
P="http://localhost:8081"
M="http://localhost:8082"
K="http://localhost:8180/realms/quarkus/protocol/openid-connect/token"
TRADER="trader1"; PASSWORD="S3cure!pass"

def req(method,url,body=None,token=None,form=False,basic=None):
    headers={"Accept":"application/json"}
    payload=None
    if body is not None:
        if form:
            headers["Content-Type"]="application/x-www-form-urlencoded"
            payload=urllib.parse.urlencode(body).encode()
        else:
            headers["Content-Type"]="application/json"
            payload=json.dumps(body).encode()
    if token: headers["Authorization"]="Bearer "+token
    if basic: headers["Authorization"]="Basic "+base64.b64encode(basic.encode()).decode()
    r=urllib.request.Request(url,data=payload,headers=headers,method=method)
    try:
        with urllib.request.urlopen(r,timeout=20) as response:
            data=response.read();status=response.status
    except urllib.error.HTTPError as ex:
        data=ex.read();status=ex.code
    except (OSError,urllib.error.URLError) as ex:
        raise SystemExit(f"Cannot reach {url}: {ex}. Check that the service is running.")
    try: decoded=json.loads(data) if data else None
    except (json.JSONDecodeError,UnicodeDecodeError): decoded=None
    return status,decoded

def check(label,response,code):
    status,data=response
    if status!=code: raise SystemExit(f"FAIL {label}: expected HTTP {code}, got {status}")
    print(f"PASS {label}: HTTP {status}")
    return data

def login(name,password):
    data=check(f"login {name}",req("POST",P+"/api/auth/login",{"username":name,"password":password}),200)
    if not isinstance(data,dict) or not data.get("accessToken"):
        raise SystemExit("Login did not return accessToken")
    return data["accessToken"]

def register(name,password):
    return req("POST",P+"/api/auth/register",{"username":name,"password":password})

def existing_trader():
    status,_=register(TRADER,PASSWORD)
    if status not in (201,409): raise SystemExit(f"Register trader1 returned {status}")
    return login(TRADER,PASSWORD)

if args.stage=="16.1":
    status,_=register(TRADER,PASSWORD)
    if status not in (201,409): raise SystemExit(f"Register trader1 returned {status}")
    print(f"PASS register trader1: HTTP {status} (409 means already registered)")
    check("duplicate registration",register(TRADER,PASSWORD),409)
    unique=uuid.uuid4().hex[:8]
    weak=check("weak password",register("weak_"+unique,"password123"),400)
    if not isinstance(weak,dict) or weak.get("error")!="WEAK_PASSWORD":
        raise SystemExit("Expected WEAK_PASSWORD response")
    token=login(TRADER,PASSWORD)
    check("anonymous /api/me",req("GET",P+"/api/me"),401)
    me=check("authenticated /api/me",req("GET",P+"/api/me",token=token),200)
    if not isinstance(me,dict) or me.get("user")!=TRADER or "TRADER" not in me.get("roles",[]):
        raise SystemExit("Unexpected JWT user or roles")
    check("malformed bearer token",req("GET",P+"/api/me",token="invalid-token"),401)
    # Use a disposable account so trader1 remains available for 16.2.
    locked="lock_"+unique
    check("register lockout test account",register(locked,PASSWORD),201)
    for i in range(5):
        check(f"wrong password {i+1}",req("POST",P+"/api/auth/login",{"username":locked,"password":"Wrong!pass1"}),401)
    check("correct password during lockout",req("POST",P+"/api/auth/login",{"username":locked,"password":PASSWORD}),401)
    print("Exercise 16.1 checks passed.")
elif args.stage=="16.2":
    token=existing_trader()
    check("trader reads portfolio 1",req("GET",P+"/api/trading/portfolio/1",token=token),200)
    check("anonymous portfolio",req("GET",P+"/api/trading/portfolio/1"),401)
    check("trader denied risk metrics",req("GET",P+"/api/trading/risk/metrics",token=token),403)
    outsider="other_"+uuid.uuid4().hex[:8]
    check("register another trader",register(outsider,PASSWORD),201)
    other=login(outsider,PASSWORD)
    check("other trader denied portfolio 1",req("GET",P+"/api/trading/portfolio/1",token=other),403)
    admin=login("admin",os.environ.get("TRADING_ADMIN_PASSWORD","Adm1n!pass"))
    name="risk1"
    payload={"username":name,"password":"R1sk!pass","roles":["RISK_OFFICER"]}
    check("trader denied user creation",req("POST",P+"/api/admin/users",payload,token=token),403)
    status,_=req("POST",P+"/api/admin/users",payload,token=admin)
    if status not in (201,409): raise SystemExit(f"Create risk1 returned {status}")
    print(f"PASS create risk1: HTTP {status} (409 means already exists)")
    risk=login(name,"R1sk!pass")
    check("risk officer reads metrics",req("GET",P+"/api/trading/risk/metrics",token=risk),200)
    trade={"portfolioId":1,"symbol":"AAPL","quantity":10,"side":"BUY","price":180.0}
    check("risk officer cannot trade",req("POST",P+"/api/trading/trade",trade,token=risk),403)
    def quantity():
        holdings=check("list holdings",req("GET",P+"/api/holdings",token=token),200)
        if not isinstance(holdings,list): raise SystemExit("Unexpected holdings format; inspect manually")
        rows=[h for h in holdings if h.get("portfolioName")=="growth" and h.get("symbol")=="AAPL"]
        if len(rows)!=1: raise SystemExit("Expected one AAPL holding in growth")
        return rows[0]["quantity"]
    before=quantity()
    if before!=50:
        raise SystemExit(f"Expected fresh seed quantity 50, got {before}. Trade NOT executed. Restart the disposable dev database or inspect your data.")
    check("trader buys 10 simulated AAPL",req("POST",P+"/api/trading/trade",trade,token=token),200)
    after=quantity()
    if after!=60: raise SystemExit(f"FAIL expected 60 AAPL, got {after}")
    print("PASS seeded AAPL quantity 50 -> 60")
    print("Exercise 16.2 checks passed.")
else:
    token=existing_trader()
    check("anonymous market API",req("GET",M+"/api/prices/AAPL"),401)
    response=check("Keycloak client-credentials grant",req("POST",K,{"grant_type":"client_credentials"},form=True,basic="quarkus-app:secret"),200)
    service_token=response.get("access_token") if isinstance(response,dict) else None
    if not service_token: raise SystemExit("Keycloak did not return access_token")
    check("market API with service token",req("GET",M+"/api/prices/AAPL",token=service_token),200)
    check("market API rejects portfolio user JWT",req("GET",M+"/api/prices/AAPL",token=token),401)
    check("anonymous portfolio valuation",req("GET",P+"/api/portfolios/growth/valuation"),401)
    result=check("portfolio valuation using OAuth client",req("GET",P+"/api/portfolios/growth/valuation",token=token),200)
    if not isinstance(result,dict) or "totalValue" not in result:
        raise SystemExit("Valuation response missing totalValue")
    print("PASS valuation returned totalValue:",result["totalValue"])
    print("Exercise 16.3 checks passed.")
