docker run -d --name web -p 8080:80 -v "$PWD/site":/usr/share/nginx/html nginx:alpine
http://localhost:8080
