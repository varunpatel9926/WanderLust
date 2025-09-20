
const Listing = require("../models/listing.js");

const { geocoding } = require("@maptiler/client");

const mapToken = process.env.MAPTILER_KEY;






module.exports.index = async (req,res) => {


    const allListings = await Listing.find({});

    res.render("./listings/index.ejs", {allListings});

};


module.exports.renderNewForm = (req, res) => {

    res.render("./listings/new.ejs")
};



module.exports.showListing = async (req, res) => {

    let {id} = req.params;
    
    const listing = await Listing.findById(id)
                            .populate({ path: "reviews" , populate: { path: "author" }})
                            .populate("owner");

    if(!listing){

        req.flash("error", "Listing you requested for does not exist!!!");

        res.redirect("/listings");

    }

    res.render("./listings/show.ejs", {listing});

};




module.exports.createListing = async (req, res, next) => {

  try {
        let url = req.file.path;
        let filename = req.file.filename;

        // Geocode the location string
        const geoResponse = await geocoding.forward(req.body.listing.location, {
            apiKey: mapToken,
        });

        const newlisting = new Listing(req.body.listing);

        // Assign owner
        newlisting.owner = req.user._id;

        // Assign image
        newlisting.image = { url, filename };

        // Assign geometry (first feature result if available)
        if (geoResponse && geoResponse.features && geoResponse.features.length > 0) {
            newlisting.geometry = {
                type: "Point",
                coordinates: geoResponse.features[0].geometry.coordinates
            };
        }

        // console.log("Geo response:", JSON.stringify(geoResponse, null, 2));


        await newlisting.save();

        req.flash("success", "New Listing Created!!!");
        res.redirect("/listings");

    } catch (err) {
        console.error("Error creating listing:", err.message);
        req.flash("error", "Could not create listing. Please try again.");
        res.redirect("/listings");
    }

    // let url = req.file.path;

    // let filename = req.file.filename;

    // console.log(url, "..", filename);



    // const newlisting = new Listing(req.body.listing);
    
    // newlisting.owner = req.user._id;

    // newlisting.image = {url, filename};

    // await newlisting.save();

    // req.flash("success", "New Listing Created!!!");

    // res.redirect("/listings");

};


module.exports.renderEditForm = async(req, res) => {

    let {id} = req.params;

    let listing = await Listing.findById(id);

    if(!listing){

        req.flash("error", "Listing you requested for does not exist!!!");

        res.redirect("/listings");

    }

    let originalImageUrl = listing.image.url;

    originalImageUrl = originalImageUrl.replace("/upload", "/upload/w_250");

    res.render("./listings/edit.ejs", { listing, originalImageUrl });

};




module.exports.updateListing = async (req, res) => {


  let { id } = req.params;

  let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing });

  // Handle image update
  if (typeof req.file !== "undefined") {
    let url = req.file.path;
    let filename = req.file.filename;
    listing.image = { url, filename };
  }

  // Re-geocode if location was updated
  if (req.body.listing.location) {
        const geoResponse = await geocoding.forward(req.body.listing.location, {
        apiKey: mapToken,
        });

        if (geoResponse && geoResponse.features && geoResponse.features.length > 0) {
        listing.geometry = {
            type: "Point",
            coordinates: geoResponse.features[0].geometry.coordinates
        };
        }
    }

      await listing.save();

    req.flash("success", "Listing Updated!!!");
    res.redirect(`/listings/${id}`);
    // let {id} = req.params;

    // let listing = await Listing.findByIdAndUpdate(id, {...req.body.listing});

    // if(typeof req.file !== "undefined"){

    //     let url = req.file.path;

    //     let filename = req.file.filename;

    //     listing.image = { url, filename };

    //     await listing.save();
    // }

    // req.flash("success", "Listing Updated!!!");

    // res.redirect(`/listings/${id}`);

};




module.exports.destroyListing = async(req, res) => {

    let {id} = req.params;

    let deletedListing = await Listing.findByIdAndDelete(id);

    console.log(deletedListing);

    req.flash("success", "Listing Deleted!!!");

    res.redirect("/listings");

};