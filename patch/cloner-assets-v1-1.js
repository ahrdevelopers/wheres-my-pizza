(function () {
    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;
    const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
    const origFetch = window.fetch;

    const HOSTs= [
        "ubg911.gitlab.io",
        "unblockedgamess3.gitlab.io",
    ];
    const CLONER_URL= "https://gamecloner.wp235.workers.dev/";
    const HOST= (document.currentScript.src.split("://")?.[1]?? "").split("/")[0];
    const GROUP= (document.currentScript.src.split("?")?.[1]?? "").split("/")?.[1]?? "";
    const GAME= (document.currentScript.src.split("?")?.[1]?? "").split("/")?.[2]?? "";
    const GAME_SLUG= GAME.split("=")[0];
    const GAME_PATH= window.location.href.split("?")[0].split("&")[0];
    console.log(`cloner-assets HOST--${HOST}-- GROUP--${GROUP}-- GAME--${GAME}-- GAME_SLUG--${GAME_SLUG}--`);

    const BackupUrl= function(url) {
        const ASSET_URL= url.replace(GAME_PATH, "");
        const FULL_ASSET_URL= `${CLONER_URL}${GROUP}/${GAME}/${ASSET_URL}`;
        if (HOSTs.includes(HOST)) {
            return FULL_ASSET_URL;
        }
        return url;
    }

    // XMLHttpRequest

    XMLHttpRequest.prototype.open = function(method, url, async, user, password) {
        this._method = method;
        this._url = url;
        this._async = async;
        this._user = user;
        this._password = password;
        this._headers = {};
        return;
    };

    XMLHttpRequest.prototype.setRequestHeader = function(h, v) {
        this._headers[h] = v;
        return;
    };

    XMLHttpRequest.prototype.send = function(body) {
        const xhr = this;
        const origUrl = this._url;
        const backupUrl = BackupUrl(origUrl);
        if (backupUrl== origUrl) {
            origOpen.call(xhr, xhr._method, origUrl, xhr._async, xhr._user, xhr._password);
            for (const h in xhr._headers) {
                origSetHeader.call(xhr, h, xhr._headers[h]);
            }
            return origSend.call(this, body);
        }
        origFetch(origUrl)
        .then(res => {
            if (res.ok) {
                origOpen.call(xhr, xhr._method, origUrl, xhr._async, xhr._user, xhr._password);
                // return origOpen.call(this, method, url, async, user, password);
            } else {
                console.warn("Fallback XHR URL:", origUrl, "->", backupUrl);
                origOpen.call(xhr, xhr._method, backupUrl, xhr._async, xhr._user, xhr._password);
                origSetHeader.call(xhr, "Client", "Cloner Assets");
            }
            for (const h in xhr._headers) {
                origSetHeader.call(xhr, h, xhr._headers[h]);
            }
            return origSend.call(this, body);
        })
        .catch(() => {
            console.warn("Fallback XHR URL2:", origUrl, "->", backupUrl);
            origOpen.call(xhr, xhr._method, backupUrl, xhr._async, xhr._user, xhr._password);
            for (const h in xhr._headers) {
                origSetHeader.call(xhr, h, xhr._headers[h]);
            }
            return origSend.call(this, body);
        });
    };

    // Fetch
    const FALLBACK_FLAG = "isFallback";

    window.fetch = async function(input, init = {}) {
        try {
            const res = await origFetch(input, init);

            if (res.status === 404) {
                console.warn('cloner-assets Fetch 404', input);

                // Tạo URL fallback
                let url = (typeof input === 'string') ? input : input.url;

                if (init[FALLBACK_FLAG]) {
                    return origFetch(input, init);
                }

                const fallbackUrl = BackupUrl(url);

                const retryInit = {
                    ...init,
                    headers: {
                        ...(init.headers || {}),
                        'Client': 'Cloner Assets'
                    },
                    [FALLBACK_FLAG]: true
                };

                console.warn('cloner-assets Fetch 404 Retry', fallbackUrl);
                return await origFetch(fallbackUrl, retryInit);
            }
            return res;
        } catch (err) {
            console.error('Fetch error:', err);
            throw err;
        }
    }
})();
