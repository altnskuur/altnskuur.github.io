---
technical: true
personal: false
date: 2026-12-12
edited: 2026-12-12T17:51:00.000Z
notion: 434945c9dc438170877deea83db8bf7d
source: "Wiki"
---
# How to Get a Domain and Connect It to Your Website

> 💡 **TIL:** A domain is only an address. You buy it from a registrar (I used Cloudflare), the website itself lives somewhere else (GitHub Pages), and DNS records are the signposts that connect the two. On 2026-12-12 I moved my site from [altnskuur.github.io](http://altnskuur.github.io/) to [altnskuur.com](http://altnskuur.com/).

## The big picture

Three separate things work together:

| Piece | What it is | What I used | Cost |
|---|---|---|---|
| Domain | The address people type | [altnskuur.com](http://altnskuur.com/) | $11.17/year |
| Registrar + DNS | The shop I bought the address from, and the "phone book" that says where it points | Cloudflare | Free (included) |
| Hosting | The computer that actually stores and serves my HTML files | GitHub Pages | Free |

What happens when someone opens my site:

```
visitor types altnskuur.com
        │
        ▼
browser asks DNS: "where is altnskuur.com?"
        │
        ▼
Cloudflare DNS answers: "185.199.108.153" (a GitHub Pages server)
        │
        ▼
browser connects to that GitHub server and asks for altnskuur.com
        │
        ▼
GitHub sees "altnskuur.com belongs to the altnskuur.github.io repo"
        │
        ▼
GitHub sends back my index.html over HTTPS 🔒
```

## 1. Choosing the name and the extension

I checked a few options before buying:

| Option | Result |
|---|---|
| [uguraltinisik.com](http://uguraltinisik.com/) | Available. Real name, good for Google, but long |
| [altinisik.com](http://altinisik.com/) | Taken |
| [ugur.com](http://ugur.com/) / .dev / .me | Taken or "premium" ($60–250+) |
| [**altnskuur.com**](http://altnskuur.com/) **/ .dev / .me** | **All available** |

I went with my nickname, **altnskuur**, and the **.com** extension because:

- People type .com by default. My nickname is already hard to spell, so the ending shouldn't be another thing to remember.
- My site is about my life (TIL, vlogs, travel), not only code. .dev would say "developer only", and .me feels a bit gimmicky.
- The personal sites I like all use .com ([brianlovin.com](http://brianlovin.com/), [leerob.com](http://leerob.com/), [berkayuzuner.com](http://berkayuzuner.com/)).
- It was the cheapest option: $11.17/year, versus $12.20 for .dev and $16.56 for .me.

Bonus: owning [altnskuur.com](http://altnskuur.com/) gives me unlimited free subdomains like [play.altnskuur.com](http://play.altnskuur.com/) or [jpeg.altnskuur.com](http://jpeg.altnskuur.com/).

## 2. Why I chose Cloudflare

- **At-cost pricing.** Cloudflare charges exactly what the registry (Verisign for .com) charges, with no markup. Many registrars give a cheap first year and then raise the renewal price. Cloudflare's renewal is the same $11.17.
- **Cheaper long term than Turkish registrars.** Natro, İsimtescil etc. let you pay in TL (around 555 TL for a .com in 2026), but renewals are often higher. Cloudflare charges in USD, which works with any Turkish card that has internet/abroad shopping turned on, or with PayPal.
- **Free extras.** WHOIS privacy (my name, address and phone are hidden from public lookups), DNS hosting, and DNSSEC are all included.
- **Everything in one place.** The same account will later give me free email forwarding ([hi@altnskuur.com](mailto:hi@altnskuur.com) → Gmail), Web Analytics, and Turnstile for my guestbook. If I ever move from GitHub Pages to Cloudflare Pages, the domain is already there.

## 3. Buying the domain

1. Searched [altnskuur.com](http://altnskuur.com/) on Cloudflare's domain search and checked the spelling letter by letter.
2. Added it to the cart, created a Cloudflare account, and paid.
3. Used my real name and email in the contact form. Cloudflare hides them publicly, but the registry needs real details, and the email is how you recover the domain.
4. Left **auto-renew on**, so the domain never expires by accident. (If a domain expires, someone else can buy it.)
5. Skipped every extra the checkout offered. A static site needs nothing else.
6. Turned on 2FA for the Cloudflare account, because that account now controls my website.

## 4. Why did we connect it with GitHub?

Buying a domain does not give you a website. It only gives you an address. The files (index.html, CSS, images) still need a computer that is online 24/7 to serve them. That's **hosting**.

My site was already hosted for free on **GitHub Pages** at [altnskuur.github.io](http://altnskuur.github.io/), and every push to my repo already redeploys it automatically. So instead of paying for hosting, I kept GitHub Pages and just pointed my new address at it.

An analogy: GitHub Pages is the house, [altnskuur.github.io](http://altnskuur.github.io/) was the old free address, and [altnskuur.com](http://altnskuur.com/) is a nicer address I bought for the same house. DNS records are the signs that send visitors to the house.

Connecting the two takes two sides:

- **GitHub side:** tell GitHub "if someone asks for [altnskuur.com](http://altnskuur.com/), serve this repo" (the custom domain setting).
- **Cloudflare side:** tell the internet "[altnskuur.com](http://altnskuur.com/) lives on GitHub's servers" (the DNS records).

Both are needed. With only one side, the visitor either never reaches GitHub, or GitHub doesn't know which site to show.

## 5. Making the repo public

My repo was private, and on a free GitHub account Pages only works for **public** repos.

Before making it public, I checked that no secret was in the code or in the git history (all 35 commits), because the whole history becomes visible. It was clean. My Notion token lives in **GitHub Actions secrets**, which stay private even in a public repo.

Then: repo Settings → General → Danger Zone → Change visibility → Public.

The alternative was GitHub Pro ($4/month) to keep the repo private. For a personal site, public code is actually a plus.

## 6. Proving I own the domain (TXT record)

GitHub profile Settings → Pages → Add a domain → [altnskuur.com](http://altnskuur.com/). GitHub gave me a TXT record to add on Cloudflare:

| Type | Name | Content |
|---|---|---|
| TXT | _github-pages-challenge-altnskuur | (a code from GitHub) |

After adding it, I clicked **Verify** on GitHub.

**Why:** only the real owner can add records to a domain's DNS, so this proves ownership. It prevents a "domain takeover", where someone else attaches my domain to their own GitHub Pages site.

On Cloudflare you type only the first part of the name. Cloudflare adds `.altnskuur.com` automatically.

## 7. Telling GitHub about the domain

In the repo: Settings → Pages:

1. **Source → GitHub Actions**, because my workflow (static.yml) builds and deploys the site.
2. Ran the workflow once (Actions → Deploy static content to Pages → Run workflow), so the Pages settings showed "Your site is live".
3. **Custom domain →** [**altnskuur.com**](http://altnskuur.com/) **→ Save.**

Because my site deploys with GitHub Actions, I didn't need a CNAME file in the repo. The setting is enough.

Bonus: once a custom domain is set, GitHub automatically redirects [altnskuur.github.io](http://altnskuur.github.io/) to [altnskuur.com](http://altnskuur.com/), so old links on my CV and LinkedIn still work.

## 8. What are A and AAAA records?

**DNS** (Domain Name System) is the internet's phone book. Computers don't find each other by names, they use numbers called **IP addresses**. DNS turns a name like [altnskuur.com](http://altnskuur.com/) into a number. Each line in that phone book is a **record**:

| Record | What it does | Example |
|---|---|---|
| **A** | Points a name to an **IPv4** address (the classic format: four numbers) | [altnskuur.com](http://altnskuur.com/) → 185.199.108.153 |
| **AAAA** | Same job, but for an **IPv6** address (the newer, longer format) | [altnskuur.com](http://altnskuur.com/) → 2606:50c0:8000::153 |
| **CNAME** | Points a name to **another name** instead of an IP | [www.altnskuur.com](http://www.altnskuur.com/) → [altnskuur.github.io](http://altnskuur.github.io/) |
| **TXT** | Stores a piece of text. Used for proofs and settings, not for traffic | the GitHub verification code |

**Why both A and AAAA?** The world is slowly moving from IPv4 (which ran out of addresses) to IPv6. Some visitors, often on mobile networks, use IPv6. With both records, everyone can reach the site the fastest way their network supports.

**Why is it called "AAAA"?** An IPv6 address is 128 bits, four times longer than a 32-bit IPv4 address. Four times an "A" = AAAA.

**What is "@"?** In DNS, @ means the root domain itself ([altnskuur.com](http://altnskuur.com/), no prefix). It's also called the **apex domain**.

## 9. Why did we add these DNS records and IP addresses?

These are the exact records I added on Cloudflare (DNS → Records → Add record):

| Type | Name | Value | Purpose |
|---|---|---|---|
| A | @ | 185.199.108.153 | [altnskuur.com](http://altnskuur.com/) → GitHub Pages (IPv4) |
| A | @ | 185.199.109.153 | same |
| A | @ | 185.199.110.153 | same |
| A | @ | 185.199.111.153 | same |
| AAAA | @ | 2606:50c0:8000::153 | [altnskuur.com](http://altnskuur.com/) → GitHub Pages (IPv6) |
| AAAA | @ | 2606:50c0:8001::153 | same |
| AAAA | @ | 2606:50c0:8002::153 | same |
| AAAA | @ | 2606:50c0:8003::153 | same |
| CNAME | www | [altnskuur.github.io](http://altnskuur.github.io/) | makes [www.altnskuur.com](http://www.altnskuur.com/) work |
| TXT | _github-pages-challenge-altnskuur | (code) | ownership proof |

**Where do these IPs come from?** They are GitHub Pages' public servers, published in GitHub's documentation ("Managing a custom domain for your GitHub Pages site"). Every GitHub Pages site with a custom apex domain uses these same addresses. GitHub tells sites apart by the domain name the browser asks for.

**Why four of each?** Redundancy. If one server or route has a problem, browsers try another one, so the site stays up.

**Why A records for the root, but CNAME for www?** DNS rules don't allow a CNAME on the root domain (@), so the root needs A/AAAA records with real IPs. Subdomains like www can use a CNAME, which simply says "same place as [altnskuur.github.io](http://altnskuur.github.io/)". The bonus: if GitHub ever changes its IPs, the www record keeps working without edits.

**Why add www at all?** Many people still type www. With both the root and www records in place, GitHub redirects [www.altnskuur.com](http://www.altnskuur.com/) to [altnskuur.com](http://altnskuur.com/) automatically.

## 10. The mistake I made: Proxied vs DNS only

Cloudflare creates new records as **Proxied** (orange cloud ☁️) by default. With that on, GitHub showed:

- "DNS check unsuccessful"
- "Domain does not resolve to the GitHub Pages server (NotServedByPagesError)"
- "Domain [altnskuur.com](http://altnskuur.com/) is not eligible for HTTPS at this time"

**Why:** when proxied, Cloudflare stands in the middle and answers DNS lookups with **its own** IP addresses instead of GitHub's. GitHub looks up [altnskuur.com](http://altnskuur.com/), doesn't see its servers, and refuses to issue an HTTPS certificate.

**Fix:** Edit each A, AAAA and CNAME record → click the cloud so it turns grey → **DNS only** → Save. A few minutes later, "Check again" on GitHub turned into ✅ DNS check successful.

> ⚠️ With GitHub Pages, keep the records on DNS only (grey cloud). The proxy can be made to work, but it complicates HTTPS and gives a small static site almost nothing.

## 11. How did we deploy this?

Deployment = getting the files from my repo onto GitHub's servers. My repo does it automatically with **GitHub Actions**, using the workflow file `.github/workflows/static.yml` ("Deploy static content to Pages").

**When it runs:**

- On every push to the main branch.
- Manually, from the Actions tab (Run workflow).
- After my Notion sync: notion-sync.yml runs every 15 minutes, commits new TIL / knowledge / collection notes from Notion, and then triggers static.yml.

**What it does, step by step:**

1. **Checkout:** downloads the repo onto a fresh GitHub server (ubuntu-latest).
2. **Build note indexes:** runs `scripts/build_til_index.py` and `scripts/build_collection_index.py` to generate `til/index.json` and `collection/index.json`.
3. **Setup Pages:** prepares the Pages configuration (this is where the custom domain setting gets picked up).
4. **Upload artifact:** packs the whole repo folder into a bundle.
5. **Deploy to GitHub Pages:** publishes that bundle. About a minute later it's live on [altnskuur.com](http://altnskuur.com/).

```
I push to main  ──or──  Notion sync (every 15 min)
        │                        │
        └──────────┬─────────────┘
                   ▼
     GitHub Actions: static.yml
     checkout → build indexes → upload → deploy
                   │
                   ▼
        GitHub Pages servers
                   │
                   ▼
   altnskuur.com (via the DNS records above)
```

The domain change didn't change this pipeline at all. The same deploy now simply answers on a new address.

## 12. HTTPS (the 🔒 padlock)

Once the DNS check passed, GitHub automatically requested a free certificate from **Let's Encrypt**. The settings page showed "TLS certificate is being provisioned" and then "Certificate Active". It can take up to an hour to be available everywhere.

The last step is ticking **Enforce HTTPS** in Settings → Pages, so every http:// visit is redirected to https://. Without a certificate, browsers show "Not secure" next to the site.

## 13. Updating the site's code

My HTML still mentioned the old address, so I changed [altnskuur.github.io](http://altnskuur.github.io/) to [altnskuur.com](http://altnskuur.com/) in:

- The link-preview tags (og:url, og:image) in index.html, cv.html and portfolio.html. These decide what the preview card shows when the site is shared on WhatsApp, LinkedIn or X.
- The terminal prompt (`visitor@altnskuur.com:~$`) and banner on the home page.
- The "opens on the live site" messages in portfolio.html.

References to the GitHub **repo** (like the code that reads my commit history) stay as `altnskuur/altnskuur.github.io`, because the repo name didn't change.

## 14. Costs

| Item | Cost |
|---|---|
| Domain ([altnskuur.com](http://altnskuur.com/)) | $11.17/year |
| Hosting (GitHub Pages) | Free |
| HTTPS certificate (Let's Encrypt via GitHub) | Free |
| DNS + WHOIS privacy (Cloudflare) | Free |
| **Total** | **about $11/year** |

## 15. Quick recipe (for next time)

- [ ] Pick the name and extension, check availability
- [ ] Buy it on Cloudflare Registrar, keep auto-renew on, turn on 2FA
- [ ] Make sure the GitHub repo is public (or have GitHub Pro)
- [ ] Settings → Pages → Source: GitHub Actions, run the workflow once
- [ ] Verify the domain: GitHub profile Settings → Pages → add the TXT record on Cloudflare → Verify
- [ ] Repo Settings → Pages → Custom domain → Save
- [ ] Cloudflare: 4× A, 4× AAAA for @, CNAME www → `your-username.github.io`
- [ ] Set every record to DNS only (grey cloud)
- [ ] Wait for ✅ DNS check successful, then the certificate, then tick Enforce HTTPS
- [ ] Update old URLs in the code, push
- [ ] Test: [altnskuur.com](http://altnskuur.com/), [www.altnskuur.com](http://www.altnskuur.com/) and [altnskuur.github.io](http://altnskuur.github.io/) all land on [https://altnskuur.com](https://altnskuur.com/)

## 16. Bonus: subdomains

Subdomains are free and unlimited. To publish another repo at, say, [play.altnskuur.com](http://play.altnskuur.com/):

1. In that repo: Settings → Pages → Custom domain → [play.altnskuur.com](http://play.altnskuur.com/).
2. On Cloudflare: add a CNAME record, name **play**, value [**altnskuur.github.io**](http://altnskuur.github.io/), DNS only.

Rule of thumb: if it belongs in my site's sidebar, it's a path ([altnskuur.com/til](http://altnskuur.com/til)). If it's its own app, it gets a subdomain ([play.altnskuur.com](http://play.altnskuur.com/)).

## Glossary

- **Domain:** the human-readable address of a site ([altnskuur.com](http://altnskuur.com/)).
- **TLD:** top-level domain, the ending (.com, .dev, .me).
- **Registrar:** the company you buy and renew a domain from (Cloudflare).
- **Registry:** the organization that runs a TLD (Verisign runs .com).
- **DNS:** the system that turns names into IP addresses.
- **IP address:** the numeric address of a computer on the internet. IPv4 is short (185.199.108.153), IPv6 is long (2606:50c0:8000::153).
- **Apex / root domain:** the domain with no prefix, written @ in DNS.
- **Subdomain:** a prefix in front of the domain (www, play, jpeg).
- **Hosting:** the servers that store and serve the site's files (GitHub Pages).
- **Proxy (Cloudflare):** Cloudflare sitting between visitors and the host. Off (DNS only) for GitHub Pages.
- **TLS/SSL certificate:** what makes HTTPS and the padlock work.
- **DNS propagation:** the few minutes (sometimes longer) it takes for DNS changes to reach everyone.
