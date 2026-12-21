#!/usr/bin/env python3
"""Add the Session 16 exercises to existing Session 15 Maven projects."""
from pathlib import Path
import argparse, re, subprocess, os, tempfile
import xml.etree.ElementTree as ET
from xml.parsers import expat

HERE=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument("stage",choices=["16.1","16.2","16.3"])
parser.add_argument("--portfolio",type=Path,required=True)
parser.add_argument("--market",type=Path)
parser.add_argument("--dry-run",action="store_true")
args=parser.parse_args()
portfolio=args.portfolio.expanduser().resolve()
market=args.market.expanduser().resolve() if args.market else None
changes={}
def fail(message): raise SystemExit(message)
def read(path):
    if path in changes: return changes[path]
    if not path.is_file(): fail(f"Missing required file: {path}")
    return path.read_text()
def write(path,content): changes[path]=content
def check_project(path):
    if path is None or not (path/"pom.xml").is_file():
        fail(f"Select an existing Maven project with pom.xml: {path}")
check_project(portfolio)
if args.stage=="16.3": check_project(market)

def copy_new(stage,service,root):
    sources=HERE/stage/service
    for f in sorted(sources.rglob("*.java")):
        dest=root/f.relative_to(sources)
        if dest.exists():
            if dest.read_text()!=f.read_text():
                fail(f"Refusing to replace modified Java file: {dest}. Compare with the supplied example.")
        else: write(dest,f.read_text())

def properties(project,entries):
    path=project/"src/main/resources/application.properties"
    data=read(path)
    existing={}
    for line in data.splitlines():
        s=line.strip()
        if s and not s.startswith(("#","!")) and "=" in s:
            key,value=s.split("=",1)
            existing[key.strip()]=value.strip()
    append=[]
    for key,value in entries.items():
        if key in existing and existing[key]!=value:
            fail(f"Existing property differs: {path}\n{key}={existing[key]}\nRequested: {key}={value}\nReview this setting manually; no files have been changed.")
        if key not in existing: append.append(f"{key}={value}")
    if append: write(path,data.rstrip()+"\n\n# Session 16 - "+args.stage+"\n"+"\n".join(append)+"\n")

def dependencies(project,items):
    path=project/"pom.xml"
    data=read(path)
    root=ET.fromstring(data)
    local=lambda tag: tag.rsplit("}",1)[-1]
    deps=next((e for e in root if local(e.tag)=="dependencies"),None)
    existing={}
    if deps is not None:
        for dep in deps:
            vals={local(c.tag):(c.text or "").strip() for c in dep}
            existing[(vals.get("groupId"),vals.get("artifactId"))]=vals.get("scope","compile")
    missing=[]
    for group,artifact,scope in items:
        if (group,artifact) in existing:
            if existing[(group,artifact)]!=scope: fail(f"Review scope of {artifact} in {path}")
        else: missing.append((group,artifact,scope))
    if not missing: return
    # Locate the end of the direct project dependencies, not dependencyManagement.
    raw=data.encode("utf-8")
    exp=expat.ParserCreate(namespace_separator=" ")
    stack=[]; endpos=[]
    def start(name,attrs): stack.append(name.split(" ")[-1])
    def end(name):
        if stack==["project","dependencies"]: endpos.append(exp.CurrentByteIndex)
        stack.pop()
    exp.StartElementHandler=start;exp.EndElementHandler=end
    exp.Parse(raw,True)
    if len(endpos)!=1 or raw[endpos[0]:endpos[0]+2]!=b"</":
        fail(f"Cannot safely locate direct dependencies in {path}; add dependencies manually.")
    pos=endpos[0]
    indent=raw[raw.rfind(b"\n",0,pos)+1:pos]
    if indent.strip(): indent=b"    "; cut=pos
    else: cut=pos-len(indent)
    # Match existing Maven namespace prefix if any.
    close=re.match(rb"</([\w.-]+:)?dependencies\s*>",raw[pos:])
    if not close: fail(f"Unsupported POM layout: {path}")
    prefix=(close.group(1) or b"").decode()
    block=""
    for group,artifact,scope in missing:
        a=indent.decode()+"    "
        block+=f"{a}<{prefix}dependency>\n{a}    <{prefix}groupId>{group}</{prefix}groupId>\n{a}    <{prefix}artifactId>{artifact}</{prefix}artifactId>\n"
        if scope!="compile": block+=f"{a}    <{prefix}scope>{scope}</{prefix}scope>\n"
        block+=f"{a}</{prefix}dependency>\n"
    result=(raw[:cut]+block.encode()+raw[cut:]).decode()
    ET.fromstring(result)
    write(path,result)

def quarkus(*names): return [("io.quarkus","quarkus-"+n,"compile") for n in names]
def protect_annotation(path,import_name,anchor,annotation):
    data=read(path)
    if not re.search(r"^import "+re.escape(import_name)+r";",data,re.M):
        m=re.search(r"^package [\w.]+;",data,re.M)
        if not m: fail(f"Cannot locate package declaration: {path}")
        data=data[:m.end()]+"\n\nimport "+import_name+";"+data[m.end():]
    if not re.search(r"^\s*"+re.escape(annotation)+r"\s*$",data,re.M):
        if len(re.findall(anchor,data,re.M))!=1:
            fail(f"Cannot safely locate annotation target: {path}. Please patch manually.")
        data=re.sub(anchor,lambda m: annotation+"\n"+m.group(0),data,count=1,flags=re.M)
    if data!=read(path): write(path,data)

def ensure_ignore():
    f=portfolio/".gitignore"
    data=f.read_text() if f.exists() else ""
    additions=[k for k in ["publicKey.pem","privateKey.pem","rsaPrivateKey.pem"] if k not in data.splitlines()]
    if additions: write(f,data.rstrip()+"\n\n# Session 16 local JWT keys\n"+"\n".join(additions)+"\n")
    # Refuse to proceed if a key is already tracked.
    if (portfolio/".git").exists() or subprocess.run(["git","-C",str(portfolio),"rev-parse","--is-inside-work-tree"],capture_output=True).returncode==0:
        r=subprocess.run(["git","-C",str(portfolio),"ls-files","--","src/main/resources/*Key.pem"],capture_output=True,text=True)
        if r.stdout.strip(): fail("JWT key files are tracked in Git. Remove them from the index and rotate any exposed private key first.")

def require_stage(stage):
    for f in (HERE/stage/"portfolio-service/src/main/java").rglob("*.java"):
        if not (portfolio/f.relative_to(HERE/stage/"portfolio-service")).is_file():
            fail(f"Install {stage} first: missing {f.name}")

keydir=portfolio/"src/main/resources"
private=keydir/"privateKey.pem"; public=keydir/"publicKey.pem"
generate=False
if args.stage=="16.1":
    copy_new("16.1","portfolio-service",portfolio)
    deps=quarkus("smallrye-jwt","smallrye-jwt-build","elytron-security-common")
    deps += [("io.quarkus","quarkus-junit5","test"),("io.rest-assured","rest-assured","test")]
    dependencies(portfolio,deps)
    properties(portfolio,{
        "mp.jwt.verify.publickey.location":"publicKey.pem",
        "mp.jwt.verify.issuer":"https://trading.example.com",
        "smallrye.jwt.sign.key.location":"privateKey.pem",
        "%prod.mp.jwt.verify.publickey.location":"${JWT_PUBLIC_KEY_PATH}",
        "%prod.smallrye.jwt.sign.key.location":"${JWT_PRIVATE_KEY_PATH}",
        "quarkus.http.auth.permission.open.paths":"/api/auth/*,/q/health/*",
        "quarkus.http.auth.permission.open.policy":"permit",
        "quarkus.http.auth.permission.api.paths":"/api/*,/graphql,/graphql/*",
        "quarkus.http.auth.permission.api.policy":"authenticated",
        "quarkus.http.auth.policy.admin-only.roles-allowed":"ADMIN",
        "quarkus.http.auth.permission.admin.paths":"/admin/*",
        "quarkus.http.auth.permission.admin.policy":"admin-only",
        "quarkus.http.test-port":"0",
        "%dev.quarkus.log.category.\"org.hibernate.orm.schema\".level":"ERROR",
        "%test.quarkus.log.category.\"org.hibernate.orm.schema\".level":"ERROR"
    })
    ensure_ignore()
    if private.exists()!=public.exists(): fail("Only one JWT key exists. Restore its matching pair or deliberately rotate both before retrying.")
    generate=not private.exists()
elif args.stage=="16.2":
    require_stage("16.1")
    copy_new("16.2","portfolio-service",portfolio)
    dependencies(portfolio,[("io.quarkus","quarkus-test-security","test")])
    properties(portfolio,{"trading.admin.username":"admin","%dev.trading.admin.password":"${TRADING_ADMIN_PASSWORD:Adm1n!pass}"})
    seed=portfolio/"src/main/resources/data.sql"
    s=read(seed)
    statement="INSERT INTO Portfolio(id, name, owner) VALUES (1, 'growth', 'trader1');"
    seq="UPDATE Portfolio_SEQ SET next_val = 52;"
    if statement not in s:
        if re.search(r"\bINSERT\s+INTO\s+Portfolio\b",s,re.I): fail(f"Existing Portfolio seed differs: {seed}. Review manually.")
        write(seed,s.rstrip()+"\n\n-- Session 16: growth portfolio owned by trader1\n"+statement+"\n"+seq+"\n")
    elif seq not in s: fail(f"Existing Portfolio seed lacks matching sequence update: {seed}. Review manually.")
    for name in ["HoldingResourceTest","PortfolioValuationTest","HoldingGraphQLTest"]:
        matches=list((portfolio/"src/test/java").rglob(name+".java"))
        if len(matches)==1:
            data=read(matches[0])
            if "@TestSecurity" not in data:
                protect_annotation(matches[0],"io.quarkus.test.security.TestSecurity",r"^@QuarkusTest\s*$",'@TestSecurity(user = "test")')
        elif len(matches)>1: fail(f"Multiple files named {name}.java; review manually.")
        else: print(f"Note: {name}.java not found; add @TestSecurity to any equivalent existing protected-API tests.")
elif args.stage=="16.3":
    require_stage("16.2")
    if "quarkus-oidc</artifactId>" in read(portfolio/"pom.xml"):
        fail("Do not install quarkus-oidc in portfolio-service alongside smallrye-jwt. Remove it first.")
    if "quarkus-smallrye-jwt</artifactId>" in read(market/"pom.xml"):
        fail("market-data-service should use OIDC, not SmallRye JWT, for incoming authentication.")
    dependencies(portfolio,quarkus("oidc-client","rest-client-oidc-filter"))
    dependencies(market,quarkus("oidc"))
    properties(market,{"quarkus.keycloak.devservices.port":"8180","%prod.quarkus.oidc.auth-server-url":"${SSO_URL}/realms/trading"})
    properties(portfolio,{
        "quarkus.oidc-client.auth-server-url":"${OIDC_URL:http://localhost:8180/realms/quarkus}",
        "quarkus.oidc-client.client-id":"${OIDC_CLIENT_ID:quarkus-app}",
        "%dev.quarkus.oidc-client.credentials.secret":"${OIDC_SECRET:secret}",
        "%prod.quarkus.oidc-client.auth-server-url":"${OIDC_URL}",
        "%prod.quarkus.oidc-client.client-id":"${OIDC_CLIENT_ID}",
        "%prod.quarkus.oidc-client.credentials.secret":"${OIDC_SECRET}",
        "quarkus.oidc-client.grant.type":"client",
        "quarkus.oidc-client.early-tokens-acquisition":"false",
        "%test.quarkus.oidc-client.client-enabled":"false"
    })
    protect_annotation(market/"src/main/java/org/acme/market/PriceResource.java","io.quarkus.security.Authenticated",r"^public class PriceResource\b.*$","@Authenticated")
    protect_annotation(portfolio/"src/main/java/org/acme/market/MarketDataClient.java","io.quarkus.oidc.client.filter.OidcClientFilter",r"^public interface MarketDataClient\b.*$","@OidcClientFilter")

for path in changes: print("Plan:",path)
if generate: print("Plan: generate a new local RSA key pair (never commit keys)")
if args.dry_run: print("Dry run complete. No files changed."); raise SystemExit(0)
# Generate first into a private temporary directory, so an OpenSSL failure does not partially edit the project.
if generate:
    with tempfile.TemporaryDirectory() as tmp:
        priv=Path(tmp)/"privateKey.pem"; pub=Path(tmp)/"publicKey.pem"
        subprocess.run(["openssl","genpkey","-algorithm","RSA","-pkeyopt","rsa_keygen_bits:2048","-out",str(priv)],check=True)
        subprocess.run(["openssl","pkey","-in",str(priv),"-pubout","-out",str(pub)],check=True)
        private_bytes=priv.read_bytes();public_bytes=pub.read_bytes()
for path,data in changes.items():
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(data)
if generate:
    for path,content in [(private,private_bytes),(public,public_bytes)]:
        fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
        with os.fdopen(fd,"wb") as f: f.write(content)
print(f"Session {args.stage} applied. Review git diff before starting Quarkus.")
