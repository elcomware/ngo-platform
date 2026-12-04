# Laragon on Windows — secure local reverse proxy

Elcomware NGO Platform runs as a Next.js/Payload Node.js service, **not** as an Apache-served folder. Laragon's default auto virtual host points to `C:\laragon\www\ngo-platform` and can accidentally expose `.env`, `.git` and the source. Never use an auto vhost's raw DocumentRoot for this application.

The repository-root `.htaccess` intentionally denies all direct Apache file requests. A custom reverse proxy bypasses that directory and connects to the Node application, which only serves approved routes.

## Before configuring

- Use Node.js 24.22.3 and a working local PostgreSQL database.
- Follow the repository's standard environment, migrations, first-owner, and optional demo seeding instructions.
- Start the Node server on local loopback with `npm run dev:laragon`, which uses the stable Webpack fallback on Windows and listens at `127.0.0.1:3000`. For comparative diagnosis, `npm run dev:laragon:turbopack` still starts the default Turbopack compiler. Stop the server before reinstalling packages.
- Set `SERVER_URL=http://ngo-platform.test` in your local private `.env`. This must match the browser origin for authentication and form protections. Do not commit `.env`.

## Laragon Apache virtual host

Laragon puts its auto Apache configuration in:

`C:\laragon\etc\apache2\sites-enabled\auto.ngo-platform.test.conf`

Rename it to `ngo-platform.test.conf` so Laragon does not regenerate your custom settings. Back up its original contents outside `sites-enabled`.

Enable Apache's `mod_proxy` and `mod_proxy_http` using Laragon's normal Apache configuration, or put this global-scope file in `sites-enabled\00-ngo-platform-proxy-modules.conf` so it is included before the host configuration:

```apache
<IfModule !proxy_module>
    LoadModule proxy_module modules/mod_proxy.so
</IfModule>
<IfModule !proxy_http_module>
    LoadModule proxy_http_module modules/mod_proxy_http.so
</IfModule>
```

For a fail-closed fallback, make an **empty** directory outside Laragon's `www` tree, for example:

`C:\laragon\etc\apache2\ngo-platform-denied-root`

Then configure `ngo-platform.test.conf`:

```apache
<VirtualHost *:80>
    ServerName ngo-platform.test
    DocumentRoot "C:/laragon/etc/apache2/ngo-platform-denied-root"
    <Directory "C:/laragon/etc/apache2/ngo-platform-denied-root">
        AllowOverride None
        Options -Indexes
        Require all denied
    </Directory>

    ProxyRequests Off
    ProxyPreserveHost On
    RequestHeader set X-Forwarded-Proto "http"
    ProxyPass "/" "http://127.0.0.1:3000/" connectiontimeout=5 timeout=75
    ProxyPassReverse "/" "http://127.0.0.1:3000/"
    Header always set X-Content-Type-Options "nosniff"
</VirtualHost>
```

The proxy directives require the two proxy modules; `RequestHeader` and `Header` require `mod_headers` (normally enabled in Laragon). Test Apache syntax before restarting, then restart Apache from the Laragon UI. The configuration is for local HTTP development only, not public hosting or HTTPS. If enabling Laragon SSL, add a separately reviewed TLS virtual host and change `SERVER_URL` to the exact HTTPS origin.

## Verification

With Node and Apache running:

```powershell
curl.exe -I http://ngo-platform.test/
curl.exe -I http://ngo-platform.test/admin/login
curl.exe -I http://ngo-platform.test/api/health
curl.exe -I http://ngo-platform.test/.env
curl.exe -I http://ngo-platform.test/.git/config
curl.exe -I http://ngo-platform.test/package.json
```

The first three must be served by Next.js; private-file URLs must not return their file contents. Actual HTTP GET responses are the definitive check when HEAD behavior differs. If Node is stopped, Apache may return a proxy error; **it must never fall back to the project directory**.

The server must remain running separately from Apache. Use the `dev:laragon` command for a loopback-bound development process. Do not use `npm run dev` for an untrusted network if it listens on all interfaces.

If an earlier virtual host exposed `.env` (HTTP 200), rotate the database and Payload secrets and any other configured credentials after repairing the host. Apache might be listening on `0.0.0.0:80`; whether the exposure was limited to your machine depends on the firewall, LAN and port forwarding. Do not print or paste secrets into diagnostic logs.

## First-owner login

The first-owner password is generated or supplied during bootstrap and is **not** part of the repository. Sign in at `http://ngo-platform.test/admin`. Keep credentials outside the webroot and never share them through the public repository.

## Notes

- This configuration does not install Drupal or CiviCRM.
- For production, use a dedicated reverse proxy/TLS deployment and distinct secrets.
- Laragon's official guide documents the `auto.` removal rule: https://laragon.org/docs/pretty-urls
- Apache's reverse proxy reference: https://httpd.apache.org/docs/2.4/mod/mod_proxy.html
