
const height = 768;
const width = 1366;

//getting context
var f = document.getElementById("mycan");
var ctx = f.getContext("2d");

//functions 
function get_rand(minim, maxim) {
    return Math.round(Math.random() * (maxim - minim));
}

function draw_dot(context) {
    context.clearRect(0, 0, width, height);

    context.beginPath();
    context.fillStyle = "red";
    context.arc(x_cord, y_cord, 10, 0, 2 * Math.PI);
    context.fill();
    context.stroke();

}

function random_move() {
    //for x
    if (Math.random() > 0.5) {
        x_cord += get_rand(0,10);
    } else {
        x_cord -= get_rand(0,10);
    }

    //for y
    if (Math.random() > 0.5) {
        y_cord += get_rand(0,10);
    } else {
        y_cord -= get_rand(0,10);
    }

    // console.log(x_cord);
    // console.log(y_cord);

    //drawing dot
    draw_dot(ctx);
}

//setting initial coordinates
var x_cord = get_rand(0, width);
var y_cord = get_rand(0, height);

window.setInterval(random_move, 100);