import { subscribe, snapshot } from 'valtio/vanilla'

export default (state, elements, i18nextInst) => {
  subscribe(state, render)
  const { input, feedback } = elements

  function render () {
    const { form } = snapshot(state)


    if (!form.valid) {
      input.classList.remove('border-transparent')
      input.classList.add('border-red-500')
      feedback.classList.add('text-red-500')
      feedback.classList.remove('text-green-500')
      feedback.textContent = i18nextInst.t(form.error)
    } else {
      input.classList.add('border-transparent')
      input.classList.remove('border-red-500')
      feedback.classList.remove('text-red-500')
      feedback.classList.add('text-green-500')
      feedback.textContent = ''
      input.value = ''
      input.focus()
    }
  }
}