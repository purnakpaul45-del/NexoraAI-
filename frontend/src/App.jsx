import { signInWithPopup } from 'firebase/auth'
import React from 'react'
import { auth, googleProvider } from '../utils/firebase'
import api from '../utils/axios'
import Home from './Pages/Home'
const App = () => {

  return (
    <>
    <Home/>
    </>
  )
}

export default App
