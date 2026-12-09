FROM nginx:alpine

COPY index.html styles.css app.js config.js icons.js avatar.svg /usr/share/nginx/html/

EXPOSE 80
