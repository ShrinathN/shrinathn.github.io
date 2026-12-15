function time_to_eighty() {
    let now_time = Math.round(Date.now() / 1000);
    let eighty_years = 3387052800;


    var tte_s = document.getElementById("tte_s");
    var tte_min = document.getElementById("tte_min");
    var tte_h = document.getElementById("tte_h");
    var tte_d = document.getElementById("tte_d");
    var tte_m = document.getElementById("tte_m");
    var tte_y = document.getElementById("tte_y");


    tte_s.innerHTML = Math.round(Number(eighty_years - now_time)).toLocaleString() + " seconds";
    tte_min.innerHTML = Math.round(Number((eighty_years - now_time) / 60)).toLocaleString() + " minutes";
    tte_h.innerHTML = Math.round(Number((eighty_years - now_time) / (60 * 60))).toLocaleString() + " hours";
    tte_d.innerHTML = Math.round(Number((eighty_years - now_time) / (60 * 60 * 24))).toLocaleString() + " days";
    tte_m.innerHTML = Math.round(Number((eighty_years - now_time) / (60 * 60 * 24 * 30))).toLocaleString()  + " months";
    tte_y.innerHTML = Math.round(Number((eighty_years - now_time) / (60 * 60 * 24 * 365.25))).toLocaleString() + " years";

}


time_to_eighty();