import { createApi } from './api.js'

createApi().listen(3000, '127.0.0.1', () => {
  console.log('API local en http://127.0.0.1:3000/tasks')
})
