/* Edit this file to connect the site to your services. */
window.VILLA_CONFIG = {
  /* Enquiry delivery on your own hosting.
     Web3Forms: endpoint "https://api.web3forms.com/submit", accessKey = your key.
     Formspree: endpoint "https://formspree.io/f/XXXXXXX", accessKey = "".
     While endpoint is empty the form says it is not connected. It never fakes success. */
  form: { endpoint: "", accessKey: "" },

  /* Optional: one finished walkthrough film that replaces the live-rendered scenes.
     marks = the second at which each of the 12 locations begins.
     Example: { src: "video/walkthrough.mp4", mobileSrc: "video/walkthrough-720.mp4",
                marks: [0,5,10,15,20,25,30,35,40,45,50,55], duration: 60 } */
  film: null
};
