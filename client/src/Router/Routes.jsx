import Dashboard from "../Component/Dashboard";
import Sidebar from "../Component/Sidebar";
import AddQuestions from "../Component/AddQuestions.jsx";
import ViewQuestions from "../Component/ViewQuestions.jsx";
import GenerateQuestion from "../Component/GenerateQuestion.jsx";
import AdaptivePractice from "../Component/AdaptivePractice.jsx";
import StudentComp from "../Component/StudentComp.jsx";
import AdminDashboard from "../Component/AdminDashboard.jsx";
import Login from "../Component/Login.jsx";
const routes=[
    {
         path:'/',
        element:<><Login/></>
    },
    {
        path:'/Dashboard',
        element:<><Dashboard/></>
    },
    {
        path:'/Sidebar',
        element:<><Sidebar/></>
    },
    {
        path:'/Add',
        element:<><AddQuestions/></>
    },
       {
        path:'/view',
        element:<><ViewQuestions/></>
    },
    {
        path:'/Generate',
        element:<><GenerateQuestion/></>
    },
     {
        path:'/Adaptive',
        element:<><AdaptivePractice/></>
     },
     {
        path:'/Admin',
        element:<><AdminDashboard/></>

     },
     {
        path:'/student',
        element:<><StudentComp/></>
     }
]
export default routes;