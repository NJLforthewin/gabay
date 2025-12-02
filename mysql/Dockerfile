FROM mysql:8.0

# Set root password and initial database (production credentials)
ENV MYSQL_ROOT_PASSWORD=F7p|CEkY*bgh
ENV MYSQL_DATABASE=u875409848_sancija
ENV MYSQL_USER=u875409848_sancija
ENV MYSQL_PASSWORD=F7p|CEkY*bgh

# Expose MySQL port
EXPOSE 3306

# Health check
HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD mysqladmin ping -h localhost -u root -p$MYSQL_ROOT_PASSWORD || exit 1
