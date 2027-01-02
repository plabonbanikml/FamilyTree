@echo off
setlocal
title FamilyTree - Self-Hosted Family Workspace
color 0A

set "MODE=dev"
set "OPEN_BROWSER=1"
set "START_PHOTO_ID=0"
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
if /i "%~1"=="--photo-id" set "START_PHOTO_ID=1"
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

echo [*] Checking Node.js and npm...
node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit((major===20&&minor>=19)||(major===22&&minor>=12)||major>=24?0:1)" >nul 2>&1
if errorlevel 1 goto node_install
where npm >nul 2>&1
if errorlevel 1 goto node_install
goto node_ready

:node_install
where winget >nul 2>&1
if errorlevel 1 (
    echo [ERROR] A compatible Node.js and npm are required, and winget is unavailable.
    echo         Install Node.js 20.19+, 22.12+, or 24+ from https://nodejs.org, then rerun.
    goto fail
)
echo [*] Installing or upgrading Node.js LTS with winget...
winget upgrade --id OpenJS.NodeJS.LTS --exact --silent --accept-package-agreements --accept-source-agreements >nul 2>&1
if errorlevel 1 (
    winget install --id OpenJS.NodeJS.LTS --exact --silent --accept-package-agreements --accept-source-agreements || goto node_install_failed
)
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit((major===20&&minor>=19)||(major===22&&minor>=12)||major>=24?0:1)" >nul 2>&1
if errorlevel 1 goto node_install_failed
where npm >nul 2>&1
if errorlevel 1 goto node_install_failed

:node_ready
for /f "delims=" %%V in ('node --version') do echo [OK] Compatible Node.js %%V and npm are available.

if exist ".env" goto env_ready
if exist "familytree_dev.sql" (
    echo [ERROR] familytree_dev.sql is present, but .env is missing.
    echo         Copy the original .env from the computer that created the database dump.
    echo         Do not paste its secrets into chat or commit the file.
    goto fail
)
echo [*] No .env file found. Generating a fresh local .env with secure secrets...
node -e "const fs=require('fs'),c=require('crypto');const p=process.argv[1]||'3000';const k=()=>c.randomBytes(32).toString('hex');const lines=['DATABASE_URL=\"mysql://root@127.0.0.1:3306/familytree_dev\"','SHADOW_DATABASE_URL=\"mysql://root@127.0.0.1:3306/familytree_shadow\"','INVITATION_CODE_SECRET=\"'+k()+'\"','BETTER_AUTH_SECRET=\"'+k()+'\"','BETTER_AUTH_URL=\"http://localhost:'+p+'\"','VAULT_ENCRYPTION_KEY=\"'+k()+'\"',''];fs.writeFileSync('.env',lines.join('\r\n'),{encoding:'utf8',flag:'wx'});console.log('[OK] Created .env for local MariaDB (root@127.0.0.1:3306/familytree_dev).');" %APP_PORT% || goto fail

:env_ready
echo [*] Checking installed dependencies...
call npm ls --depth=0 >nul 2>&1
if not errorlevel 1 goto deps_ready
echo [*] Installing or repairing missing project dependencies...
call npm install --prefer-offline --no-audit --no-fund || goto fail

:deps_ready
node -e "const fs=require('fs'),dotenv=require('dotenv');const port=String(process.argv[1]),file='.env',contents=fs.readFileSync(file,'utf8'),values=dotenv.parse(contents),raw=values.BETTER_AUTH_URL;if(raw){const url=new URL(raw);if(['localhost','127.0.0.1','[::1]'].includes(url.hostname.toLowerCase())&&url.port!==port){url.port=port;const updated=contents.replace(/^BETTER_AUTH_URL\s*=.*$/m,'BETTER_AUTH_URL=\"'+url.href+'\"');if(updated===contents)throw new Error('Could not update BETTER_AUTH_URL in .env');fs.writeFileSync(file,updated,{encoding:'utf8'});console.log('[OK] Updated local BETTER_AUTH_URL for port '+port+'.');}}" %APP_PORT% || goto fail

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

echo [*] Checking for a saved FamilyTree database...
node "scripts\prepare-database.js" || goto fail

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

node -e "const h=require('http');const p=process.argv[1];let body='';const r=h.get('http://127.0.0.1:'+p+'/',s=>{s.setEncoding('utf8');s.on('data',c=>{if(body.length<32768)body+=c.slice(0,32768-body.length);});s.on('end',()=>{const familyTree=/<title[^>]*>[^<]*FamilyTree[^<]*<\/title>/i.test(body);process.exit(familyTree?(s.statusCode<500?0:3):2);});});r.setTimeout(1500,()=>{r.destroy();process.exit(1)});r.on('error',()=>process.exit(1));" %APP_PORT% >nul 2>&1
set "APP_CHECK_RC=%ERRORLEVEL%"
if "%APP_CHECK_RC%"=="0" goto already_running
if "%APP_CHECK_RC%"=="2" goto port_in_use
if "%APP_CHECK_RC%"=="3" goto running_unhealthy

:app_not_running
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

goto start_mode

:already_running
echo.
echo [OK] FamilyTree is already running on port %APP_PORT%. Skipping duplicate start.
node -e "const os=require('os'),cp=require('child_process');const p=process.argv[1],open=process.argv[2]==='1';const u='http://localhost:'+p;console.log('[READY] This computer: '+u);for(const [k,list] of Object.entries(os.networkInterfaces())){for(const a of list||[]){if(a.family==='IPv4'&&!a.internal&&!a.address.startsWith('169.254.'))console.log('[LAN] '+k+': http://'+a.address+':'+p);}}console.log('');if(open)cp.execFile('rundll32.exe',['url.dll,FileProtocolHandler',u],()=>{});" %APP_PORT% %OPEN_BROWSER%
exit /b 0

:port_in_use
echo [ERROR] Port %APP_PORT% is responding, but it does not look like FamilyTree.
echo         Close the other app or choose another port with --port.
goto fail

:running_unhealthy
echo [ERROR] FamilyTree is already using port %APP_PORT% but returned a server error.
echo         Check the running app before starting another instance.
goto fail

:start_mode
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

:node_install_failed
echo [ERROR] Node.js could not be installed or upgraded to a supported version.
echo         Use winget with install permission, or install Node.js 20.19+, 22.12+, or 24+ manually.
goto fail

:fail
echo.
echo [ERROR] FamilyTree could not start. See the message above.
if "%OPEN_BROWSER%"=="1" pause
exit /b 1
