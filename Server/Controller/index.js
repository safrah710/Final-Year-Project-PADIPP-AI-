import express from 'express';
import Questioncontroller from './Questioncontroller.js';
import Ascontroller from './AssesmentController.js';
const controller=express.Router();
controller.use('/Questions',Questioncontroller)
controller.use('/Ass',Ascontroller);
export default controller;