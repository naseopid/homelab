# ola://homelab — static terminal site
# Pinned nginx tag on purpose: unpinned `latest` is how a rebuild
# silently changes behaviour. Bump the tag deliberately, via a PR.
FROM nginx:1.27.4-alpine

# Static files only — no build step, no runtime dependencies.
COPY site/ /usr/share/nginx/html/

EXPOSE 80
# nginx:alpine already runs nginx in the foreground via its default CMD.
