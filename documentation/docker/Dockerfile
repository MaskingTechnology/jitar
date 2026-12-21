# Jitar docs
# Build this image from the document root directory

FROM nginx/nginx-unprivileged:stable-alpine3.24-perl
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docs/.vitepress/dist /usr/share/nginx/html
