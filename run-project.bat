@echo off
setlocal
title FamilyTree - Self-Hosted Family Workspace
color 0A

set "MODE=dev"
set "OPEN_BROWSER=1"
set "START_PHOTO_ID=1"
set "RUN_MIGRATE=0"
if defined PORT (
    set "APP_PORT=%PORT%"
) else (
    set "APP_PORT=3000"
)

:parse_args
if "%~1"=="" goto args_done
if /i "%~1"=="--prod" set "MODE=prod"
if /i "%~1"=="--dev" set "MODE=dev"
if /i "%~1"=="--no-open" set "OPEN_BROWSER=0"
if /i "%~1"=="--no-photo-id" set "START_PHOTO_ID=0"
if /i "%~1"=="--migrate" set "RUN_MIGRATE=1"
if /i "%~1"=="--port" (
    if not "%~2"=="" (
        set "APP_PORT=%~2"
        shift
    )
)
shift
goto parse_args

:args_done
set "PROJECT_DIR=%~dp0"
if not exist "%PROJECT_DIR%package.json" (
    if exist "%USERPROFILE%\Desktop\Family-Tree\package.json" (
        set "PROJECT_DIR=%USERPROFILE%\Desktop\Family-Tree\"
    )
)
if not exist "%PROJECT_DIR%package.json" (
    echo [ERROR] Could not find the Family-Tree project folder.
    goto fail
)
cd /d "%PROJECT_DIR%" || goto fail

echo ==================================================
echo   FamilyTree Launcher  [mode: %MODE%, port: %APP_PORT%]
echo ==================================================

node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
    echo [ERROR] FamilyTree requires Node.js 20 or newer.
    echo         Download Node.js LTS from https://nodejs.org
    goto fail
)

if exist ".env" goto env_ready
echo [*] No .env file found. Generating a fresh local .env with secure secrets...
node -e "const fs=require('fs'),c=require('crypto');const p=process.argv[1]||'3000';const k=()=>c.randomBytes(32).toString('hex');const lines=['DATABASE_URL=\"mysql://root@127.0.0.1:3306/familytree_dev\"','SHADOW_DATABASE_URL=\"mysql://root@127.0.0.1:3306/familytree_shadow\"','INVITATION_CODE_SECRET=\"'+k()+'\"','BETTER_AUTH_SECRET=\"'+k()+'\"','BETTER_AUTH_URL=\"http://localhost:'+p+'\"','VAULT_ENCRYPTION_KEY=\"'+k()+'\"',''];fs.writeFileSync('.env',lines.join('\r\n'),{encoding:'utf8',flag:'wx'});console.log('[OK] Created .env for local MariaDB (root@127.0.0.1:3306/familytree_dev).');" %APP_PORT% || goto fail

:env_ready
node -e "const h=require('http');const p=process.argv[1];const r=h.get('http://127.0.0.1:'+p+'/en',s=>{s.resume();process.exit(s.statusCode<500?0:1)});r.setTimeout(1500,()=>{r.destroy();process.exit(1)});r.on('error',()=>process.exit(1));" %APP_PORT% >nul 2>&1
if errorlevel 1 goto not_running
echo.
echo [OK] FamilyTree is already running on port %APP_PORT%. Skipping duplicate start.
node -e "const os=require('os'),cp=require('child_process');const p=process.argv[1],open=process.argv[2]==='1';const u='http://localhost:'+p;console.log('[READY] This computer: '+u);for(const [k,list] of Object.entries(os.networkInterfaces())){for(const a of list||[]){if(a.family==='IPv4'&&!a.internal&&!a.address.startsWith('169.254.'))console.log('[LAN] '+k+': http://'+a.address+':'+p);}}console.log('');if(open)cp.execFile('rundll32.exe',['url.dll,FileProtocolHandler',u],()=>{});" %APP_PORT% %OPEN_BROWSER%
exit /b 0

:not_running

echo [*] Checking installed dependencies...
node -e "const fs=require('fs');try{const m=JSON.parse(fs.readFileSync('package.json','utf8'));if(!fs.existsSync('node_modules/next/package.json')||!fs.existsSync('node_modules/@prisma/client/package.json'))process.exit(1);for(const k of ['dependencies','devDependencies']){for(const n of Object.keys(m[k]||{})){if(!fs.existsSync('node_modules/'+n+'/package.json'))process.exit(1);}}process.exit(0);}catch{process.exit(1);}" >nul 2>&1
if not errorlevel 1 goto deps_ready
echo [*] Installing missing dependencies...
call npm install --prefer-offline --no-audit --no-fund || goto fail

:deps_ready
echo [*] Checking MariaDB on 127.0.0.1:3306...
node -e "const n=require('net');const s=n.connect(3306,'127.0.0.1');const d=c=>{try{s.destroy()}catch{}process.exit(c)};s.setTimeout(1000,()=>d(1));s.on('connect',()=>d(0));s.on('error',()=>d(1));" >nul 2>&1
if not errorlevel 1 goto db_ready
if exist "C:\xampp\mysql\bin\mysqld.exe" goto start_xampp_db
echo [ERROR] MariaDB is not running on 127.0.0.1:3306.
echo         Start MySQL/MariaDB from XAMPP Control Panel and try again.
goto fail

:start_xampp_db
echo [*] Starting XAMPP MariaDB in the background...
if exist "C:\xampp\mysql\bin\my.ini" (
    start "MariaDB (XAMPP)" /min "C:\xampp\mysql\bin\mysqld.exe" --defaults-file="C:\xampp\mysql\bin\my.ini" --standalone
) else (
    start "MariaDB (XAMPP)" /min "C:\xampp\mysql\bin\mysqld.exe" --standalone
)
node -e "const n=require('net');let tries=0;const check=()=>{const s=n.connect(3306,'127.0.0.1');const done=ok=>{try{s.destroy()}catch{}if(ok)process.exit(0);if(++tries>=20)process.exit(1);setTimeout(check,750);};s.setTimeout(600,()=>done(false));s.on('connect',()=>done(true));s.on('error',()=>done(false));};check();" >nul 2>&1
if errorlevel 1 (
    echo [ERROR] MariaDB did not start on port 3306 within 15 seconds.
    echo         Start MySQL/MariaDB from XAMPP Control Panel and try again.
    goto fail
)

:db_ready
echo [OK] MariaDB is running on port 3306.

echo [*] Checking database and migrations...
node -e "require('dotenv/config');const fs=require('fs'),path=require('path'),mariadb=require('mariadb');(async()=>{let conn;try{const raw=process.env.DATABASE_URL;if(!raw)throw new Error('DATABASE_URL missing in .env');const u=new URL(raw);const db=u.pathname.replace(/^\/+/,'');if(!db)throw new Error('Database name missing in DATABASE_URL');const opts={host:u.hostname,port:Number(u.port||3306),user:decodeURIComponent(u.username||'root'),connectTimeout:5000};if(u.password)opts.password=decodeURIComponent(u.password);conn=await mariadb.createConnection(opts);const q=String.fromCharCode(96);const safeDb=q+db.replace(/`/g,'``')+q;await conn.query('CREATE DATABASE IF NOT EXISTS '+safeDb+' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');const expected=fs.existsSync('prisma/migrations')?fs.readdirSync('prisma/migrations',{withFileTypes:true}).filter(e=>e.isDirectory()&&fs.existsSync(path.join('prisma/migrations',e.name,'migration.sql'))).map(e=>e.name):[];const tbl=await conn.query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME=?',[db,'_prisma_migrations']);if(!tbl.length){process.exit(expected.length?2:0);}const rows=await conn.query('SELECT migration_name FROM '+safeDb+'.'+q+'_prisma_migrations'+q+' WHERE finished_at IS NOT NULL');const done=new Set(rows.map(r=>r.migration_name));const pending=expected.some(m=>!done.has(m));process.exit(pending?2:0);}catch(e){console.error('[ERROR] Database check failed: '+(e.message||e));process.exit(1);}finally{if(conn)await conn.end().catch(()=>{});}})();"
set "DB_RC=%ERRORLEVEL%"
if "%DB_RC%"=="1" (
    echo         Check DATABASE_URL credentials in .env and verify MariaDB is healthy.
    goto fail
)
if "%DB_RC%"=="2" set "RUN_MIGRATE=1"
if "%RUN_MIGRATE%"=="0" echo [OK] Database schema is up to date.

node -e "const fs=require('fs');try{const a=fs.statSync('prisma/schema.prisma').mtimeMs;const b=fs.statSync('node_modules/.prisma/client/index.js').mtimeMs;process.exit(b>=a?0:1);}catch{process.exit(1);}" >nul 2>&1
if errorlevel 1 (
    echo [*] Generating Prisma Client...
    call npx prisma generate || goto fail
) else (
    echo [OK] Prisma Client is up to date.
)

if "%RUN_MIGRATE%"=="1" (
    echo [*] Applying database migrations...
    call npx prisma migrate deploy || goto fail
    echo [OK] Database migrations applied.
)

if not "%START_PHOTO_ID%"=="1" goto photo_id_done
node -e "const n=require('net');const s=n.connect(8091,'127.0.0.1');const d=c=>{try{s.destroy()}catch{}process.exit(c)};s.setTimeout(800,()=>d(1));s.on('connect',()=>d(0));s.on('error',()=>d(1));" >nul 2>&1
if not errorlevel 1 (
    echo [OK] Local Photo ID service is already running on port 8091.
    goto photo_id_done
)
if exist "services\local-photo-id\.venv\Scripts\python.exe" (
    if exist "services\local-photo-id\server.py" (
        echo [*] Starting optional local Photo ID service on port 8091...
        start "FamilyTree Photo ID" /min cmd /c "cd /d ""%PROJECT_DIR%services\local-photo-id"" && .venv\Scripts\python.exe server.py"
    )
)

:photo_id_done

if /i "%MODE%"=="prod" goto start_prod

:start_dev
echo [*] Starting FamilyTree in development mode...
echo [*] Keep this window open. Press Ctrl+C to stop.
echo.
start "" /b node -e "const h=require('http'),os=require('os'),cp=require('child_process');const p=process.argv[1],open=process.argv[2]==='1';let tries=0;const wait=()=>{const r=h.get('http://127.0.0.1:'+p+'/en',s=>{s.resume();if(s.statusCode<500){const u='http://localhost:'+p;console.log('\n[READY] This computer: '+u);for(const [k,list] of Object.entries(os.networkInterfaces())){for(const a of list||[]){if(a.family==='IPv4'&&!a.internal&&!a.address.startsWith('169.254.'))console.log('[LAN] '+k+': http://'+a.address+':'+p);}}console.log('[*] On another device, use a [LAN] URL above.\n');if(open)cp.execFile('rundll32.exe',['url.dll,FileProtocolHandler',u],()=>{});process.exit(0);}retry();});r.setTimeout(1500,()=>{r.destroy();retry();});r.on('error',retry);};const retry=()=>{if(++tries>=120)process.exit(0);setTimeout(wait,1000);};setTimeout(wait,1500);" %APP_PORT% %OPEN_BROWSER%
node "node_modules\next\dist\bin\next" dev --hostname 0.0.0.0 --port %APP_PORT% || goto fail
exit /b 0

:start_prod
echo [*] Checking cached production build...
node -e "const fs=require('fs'),p=require('path'),c=require('crypto');const fp=()=>{const h=c.createHash('sha256');h.update(JSON.stringify([1,p.resolve('.'),process.versions.node,process.platform,process.arch]));for(const k of Object.keys(process.env).filter(x=>x.startsWith('NEXT_PUBLIC_')).sort())h.update(k+'\0'+process.env[k]+'\0');const add=f=>{h.update(f+'\0').update(fs.readFileSync(f)).update('\0')};const walk=d=>{if(!fs.existsSync(d))return;for(const e of fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const f=p.join(d,e.name);if(e.isDirectory())walk(f);else if(e.isFile())add(f);}};for(const d of ['src','public','messages'])walk(d);for(const f of ['prisma/schema.prisma','package.json','package-lock.json','tsconfig.json','next.config.mjs','prisma.config.mjs','.env']){if(fs.existsSync(f))add(f);}return h.digest('hex');};const bid=()=>{const req=['.next/BUILD_ID','.next/required-server-files.json','.next/prerender-manifest.json','.next/server/app'];return req.every(f=>fs.existsSync(f))?fs.readFileSync('.next/BUILD_ID','utf8').trim():null;};try{const s=JSON.parse(fs.readFileSync('node_modules/.cache/familytree-launcher/production.json','utf8'));const id=bid();process.exit(id&&s.id===id&&s.fingerprint===fp()?0:1);}catch{process.exit(1);}" >nul 2>&1
if not errorlevel 1 (
    echo [OK] Reusing unchanged production build. No rebuild needed.
    goto prod_launch
)
echo [*] Building FamilyTree for production. Please wait...
if exist "node_modules\.cache\familytree-launcher\production.json" del /q "node_modules\.cache\familytree-launcher\production.json"
call npm run build || goto fail
node -e "const fs=require('fs'),p=require('path'),c=require('crypto');const h=c.createHash('sha256');h.update(JSON.stringify([1,p.resolve('.'),process.versions.node,process.platform,process.arch]));for(const k of Object.keys(process.env).filter(x=>x.startsWith('NEXT_PUBLIC_')).sort())h.update(k+'\0'+process.env[k]+'\0');const add=f=>{h.update(f+'\0').update(fs.readFileSync(f)).update('\0')};const walk=d=>{if(!fs.existsSync(d))return;for(const e of fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const f=p.join(d,e.name);if(e.isDirectory())walk(f);else if(e.isFile())add(f);}};for(const d of ['src','public','messages'])walk(d);for(const f of ['prisma/schema.prisma','package.json','package-lock.json','tsconfig.json','next.config.mjs','prisma.config.mjs','.env']){if(fs.existsSync(f))add(f);}const id=fs.readFileSync('.next/BUILD_ID','utf8').trim();fs.mkdirSync('node_modules/.cache/familytree-launcher',{recursive:true});fs.writeFileSync('node_modules/.cache/familytree-launcher/production.json',JSON.stringify({id,fingerprint:h.digest('hex')}));" || goto fail

:prod_launch
echo [*] Starting FamilyTree in production mode...
echo [*] Note: Strict auth rate limits are active in production mode.
echo [*] Keep this window open. Press Ctrl+C to stop.
echo.
start "" /b node -e "const h=require('http'),os=require('os'),cp=require('child_process');const p=process.argv[1],open=process.argv[2]==='1';let tries=0;const wait=()=>{const r=h.get('http://127.0.0.1:'+p+'/en',s=>{s.resume();if(s.statusCode<500){const u='http://localhost:'+p;console.log('\n[READY] This computer: '+u);for(const [k,list] of Object.entries(os.networkInterfaces())){for(const a of list||[]){if(a.family==='IPv4'&&!a.internal&&!a.address.startsWith('169.254.'))console.log('[LAN] '+k+': http://'+a.address+':'+p);}}console.log('[*] On another device, use a [LAN] URL above.\n');if(open)cp.execFile('rundll32.exe',['url.dll,FileProtocolHandler',u],()=>{});process.exit(0);}retry();});r.setTimeout(1500,()=>{r.destroy();retry();});r.on('error',retry);};const retry=()=>{if(++tries>=120)process.exit(0);setTimeout(wait,1000);};setTimeout(wait,1000);" %APP_PORT% %OPEN_BROWSER%
node "node_modules\next\dist\bin\next" start --hostname 0.0.0.0 --port %APP_PORT% || goto fail
exit /b 0

:fail
echo.
echo [ERROR] FamilyTree could not start. See the message above.
if "%OPEN_BROWSER%"=="1" pause
exit /b 1
