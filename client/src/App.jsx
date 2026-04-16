import React from 'react'
import {createBrowserRouter,RouterProvider} from 'react-router-dom';
import {Toaster} from 'react-hot-toast';
import routes from './Router/Routes';
function App() {
  let routes1=createBrowserRouter(routes);
  return (
    <>
    <RouterProvider router={routes1}/>
    <Toaster/>
    </>

  )
}

export default App