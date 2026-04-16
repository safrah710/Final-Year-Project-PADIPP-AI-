import React from 'react'
import {useNavigate} from 'react-router-dom'
import '../CSS/Sidebar.css'
function Sidebar() {
  let navigate=useNavigate();
  return (
    <>
    <div className='side'>
      <div className='side-top'>
        <img className='img1' src='../public/qp.png'/>
        <p className='side-top-para1'>Question Portal</p>
        <p className='side-top-para2'>Archival & Generation</p>
      </div>
      <div className='side-middle'>
        <div className='side-mid1' onClick={()=>{
          navigate('/Dashboard');
        }}>
            <p className='side-mid-para1'><i class="fa-solid fa-house"></i> Dashboard</p>
        </div>
         <div className='side-mid2' onClick={()=>{
          navigate('/view');
         }}><p className='side-mid-para2'><i class="fa-solid fa-clipboard"></i> View Questions</p></div>
         <div className='side-mid3' onClick={()=>{
          navigate('/Add');
         }}><p className='side-mid-para3'><i class="fa-solid fa-notes-medical"></i> Add questions</p></div>

         <div className='side-mid3' onClick={()=>{
          navigate('/Generate');
         }}><p className='side-mid-para3'><i class="fa-solid fa-plus"></i> Generate questions</p></div>
        <div className='side-mid3' onClick={()=>{
  navigate('/');
}}>
  <p className='side-mid-para3'>
    <i class="fa-solid fa-file-lines"></i> Assessment
  </p>
</div>
         <hr/>

      </div>
     
    </div>
    </>
  )
}

export default Sidebar