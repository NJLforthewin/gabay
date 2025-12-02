FROM mysql:8.0

# Set root password and initial database
ENV MYSQL_ROOT_PASSWORD=supersecret123
ENV MYSQL_DATABASE=gabaydb
ENV MYSQL_USER=gabayuser
ENV MYSQL_PASSWORD=gabaypass123

# Expose MySQL port
EXPOSE 3306

# Health check
HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD mysqladmin ping -h localhost -u root -p$MYSQL_ROOT_PASSWORD || exit 1
