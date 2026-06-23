const express = require('express')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const cookieParser =  require('cookie-parser');

const app = express();

app.use(express.urlencoded({extended:true}))
app.use(express.json());
app.set("view engine","ejs");

const secretkey = "12345678";

let users = [];

app.get("/",(req,res)=>{
    res.render('login',{msg:""});

});

app.post("/login",async(req,res)=>{
    const username = req.body.username;
    const password = req.body.password;

    const user = users.find(u=> u.username == username)
    if(!user){
        res.render("login",{msg:"Invalid Credentials"})
    }
    const isMatch = await bcrypt.compare(password,user.password);
    if(!isMatch){
        res.render("login",{msg:"Invalid credentials"})
    }

    const token = jwt.sign(
        {
        username:user.username
        },
        secretkey,
        {
         expiresIn:"1hr"
        }
        )
        res.cookie("token",token);
        res.render('profile',{username:username})
})
function verifyToken(res,req,next){
    const token = req.cookie.token;
    if(!token){
        return redirect('/');
    }
    try{
        const decoded = jwt.verify(
        token ,secretkey);
        req.user =decoded;
        next();
    }catch(e){
        return res.send("Invalid Token")
    }
}

app.get("/register",(req,res)=>{
    res.render("signup")
})

app.post("/register",async(req,res)=>{
    const username = req.body.username;
    const password = req.body.password;
    const encrypted_password = await bcrypt.hash(password,10);

users.push({
    "username": username,
    "password": encrypted_password
});
res.redirect("/");
});

app.get("/home",verifyToken,(req,res)=>{
    res.render("home",{user:req.user})

})

app.get("/profile",verifyToken,(req,res)=>{
    res.render("profile",{user:req.user})

})


app.listen(5000,()=>{
    console.log('running')
});