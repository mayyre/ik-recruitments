import time
from celery.result import AsyncResult

from django.conf import settings

# run inside container with Django settings available
from project.celery import app

if __name__ == '__main__':
    res = app.send_task('apps.core.tasks.ping_task', args=['hello-smoke'])
    print('sent', res.id)
    for i in range(10):
        r = AsyncResult(res.id, app=app)
        if r.ready():
            print('result:', r.result)
            break
        print('waiting...')
        time.sleep(1)
    else:
        print('no result after waiting')
        exit(2)
