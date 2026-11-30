import * as yup from 'yup'
import { proxy } from 'valtio/vanilla'
import initView from './view.js'

yup.setLocale({
  mixed: {
    required: 'Не должно быть пустым',
    notOneOf: 'RSS уже существует'
  },
  string: {
    url: 'Ссылка должна быть валидным URL'
  }
})

export default () => {

  const state = proxy({
    form: {
      urls: [],
      error: null,
      status: 'filling',
      valid: null
    }
  })

  const validateURL = (url) => {
    const schema = yup.string().required().url().notOneOf(state.form.urls)
    return schema.validate(url.trim())
   
  }

  const input = document.getElementById('url-input')
  const feedback = document.querySelector('.feedback')
  const form = document.querySelector('.rss-form')
  const elements = { input, feedback, form }

  initView(state, elements)

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const url = new FormData(e.target).get('url')

    validateURL(url).then(validUrl => {
      state.form.urls.push(validUrl)
      state.form.error = null
      state.form.valid = true
    }).catch(error => {
      state.form.error = error.message
      state.form.valid = false
    })   
    
  })   
}