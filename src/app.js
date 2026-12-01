import * as yup from 'yup'
import { proxy } from 'valtio/vanilla'
import initView from './view.js'
import i18next from 'i18next'
import resources from './locales/index.js'

yup.setLocale({
  mixed: {
    required: 'errors.required',
    notOneOf: 'errors.notOneOf'
  },
  string: {
    url: 'errors.invalidUrl'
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

  const i18nextInstance = i18next.createInstance()

  return i18nextInstance.init({ lng: 'ru', resources }).then(() => {
    
    initView(state, elements, i18nextInstance)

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
  })   
}