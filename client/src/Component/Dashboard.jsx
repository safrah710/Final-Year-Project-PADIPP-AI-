import React from 'react'
import Sidebar from './Sidebar'
import '../CSS/Dashboard.css'
import { useNavigate } from 'react-router-dom'
function Dashboard() {
    let navigate=useNavigate();
  return (
    <>
    <Sidebar/>
    <div className='main-dash'>
        <div className='main-dash1'>
            <h1 className='main-dash-para1'>Welcome to the Question Portal</h1>
            <p className='main-dash-para2'>Manage and Generate questions papers Easily</p>
        </div>
        <div className='mid-dash'>
             <img src='../public/img2.png' className='mid-dash-img' />
        </div>
        <div className='bot-dash'>
            <div className='bot-dash1' onClick={()=>{
                navigate('/view')
            }}>
                <div className='bot-dash1-img'>
                     <img src='../public/view.png' className='bot-dash1-img1'/>
                </div>
                <div className='bot-dash1-content'>
                    <h2 className='bot-dash1-para1'>View questions</h2>
                    <p className='bot-dash1-para2'>Browse and Search questions</p>
                </div>
            </div>
            <div className='bot-dash2'onClick={()=>{
                navigate('/Add')
            }}>
             <div className='bot-dash2-img'>
                  <img src='../public/add.png' className='bot-dash2-img1'/>
                </div>
                <div className='bot-dash2-content'>
                    <h2 className='bot-dash2-para1'>Add questions</h2>
                    <p className='bot-dash2-para2'>Manualy upload question papers</p>
                </div>
            </div>
        </div>

    </div>
    </>
  )
}

export default Dashboard