import Link from '../models/linkCollection.js';
import Tag from '../models/tagCollection.js';

// Validamos los datos antes de consultar o modificar la base de datos.
const validText = value => typeof value === 'string' && value.trim().length > 0;
const validUrl = value => {
    if (!validText(value) || value.length > 2048) return false;
    try {
        const parsed = new URL(value.trim());
        return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password;
    } catch {
        return false;
    }
};
const validFields = (title, url, description) => validText(title) && title.trim().length <= 120 && validUrl(url) && validText(description) && description.trim().length <= 1000;
const validTag = value => validText(value) && value.trim().length <= 60;
const validId = id => typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id);

const handleWriteError = (error, res) => {
    if (error.code === 11000) {
        return res.status(409).json({ message: "El enlace o etiqueta ya existe" });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({ message: "Datos invalidos", error: error.message });
    }
    console.error(error);
    return res.status(500).json({ message: "Error en el servidor" });
};


const createLinks = async (req, res) => {
    try {

        const { title, url, description, tag } = req.body ?? {};
        
        // Validamos si completaron los campos de titulo y enlace
        if(!validFields(title, url, description) || !validTag(tag)) {
            return res.status(400).json({ message : "Titulo (maximo 120), URL HTTP/HTTPS, descripcion (maximo 1000) y etiqueta (maximo 60) requeridos"});
        }
        
        // Verificamos si el titulo y enlace no es igual a alguno que ya tenemos en la DB.
        const existingLink = await Link.findOne({ url : url.trim() });
        
        if (existingLink) {
            return res.status(400).json({ message: "Link existente pruebe otro"});
        }
        
        // Buscamos si la etiqueta ya existe en la base de datos
        const tagName = tag.trim().toLowerCase();
        let tagDoc = await Tag.findOne({ name: tagName });
        
        // Si no existe la etiqueta en la base de datos, la creamos y la guardamos
        if(!tagDoc) {
            tagDoc = new Tag({ name: tagName });
            await tagDoc.save();
        }
        
        const newLink = new Link({ title, url, description, tag: tagDoc._id });
        const savedItem = await newLink.save();
        
        res.status(201).json({ savedItem });
    
    } catch (error) {
        return handleWriteError(error, res);
    }    
};


const createTag = async(req, res) => {
    const { name } = req.body ?? {};
    
    try {
        if(!validTag(name)) {
            return res.status(400).json({ message: "Etiqueta requerida (maximo 60 caracteres)"});
        }
        
        const newName = new Tag({ name : name.trim().toLowerCase() });
        const savedName = await newName.save();
        
        res.status(200).json(savedName);
    
    } catch (error) {
        return handleWriteError(error, res);
    }
};

const updateLink = async(req, res) => {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ message: "Identificador invalido" });
    const { title, url, description } = req.body ?? {};

    try {
        if(!validFields(title, url, description)) {
            return res.status(400).json({ message : "Titulo (maximo 120), URL HTTP/HTTPS y descripcion (maximo 1000) requeridos" });
        };
    
        const updateItem = await Link.findByIdAndUpdate(id, { title, url, description }, { returnDocument: 'after', runValidators: true }); // Para que devuelva el documento actualizado.
    
        if(!updateItem) {
            return res.status(404).json({ message: "Recurso no encontrado" });
        }
    
        res.status(200).json(updateItem)
    
    } catch(error) {
        return handleWriteError(error, res);
    } 

}

const addComment = async (req, res) => {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ message: "Identificador invalido" });
    const { text } = req.body ?? {};

    try {
        if(!validText(text) || text.length > 100) {
            return res.status(400).json({ message: "Comentario requerido (maximo 100 caracteres)"});
        }

        const updateComment = await Link.findByIdAndUpdate(
            id, 
            {$push: { comments: text }}, // operador especial que permite agregar un nuevo elemento al final del array.
            { returnDocument : 'after', runValidators: true }
        );
        
        if(!updateComment) {
            return res.status(404).json({ message: "Enlace no encontrado" });
        }
        
        res.status(200).json({ comments: updateComment.comments}); // Devolvemos el arrey de comentarios
    
    } catch (error) {
        return handleWriteError(error, res);
    }
};


const addVote = async (req, res) => {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ message: "Identificador invalido" });

    try {
        const updateVote = await Link.findByIdAndUpdate(id, { $inc: { vote: 1 } }, { returnDocument : 'after'});
        
        if(!updateVote) {
            return res.status(404).json({ message: "Enlace no encontrado" });
        }
        
        res.status(200).json({ vote: updateVote.vote }); // Devolvemos solo los votos actualizados.
    
    } catch (error) {
        return handleWriteError(error, res);
    }
};

const deleteLink = async (req, res) => {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ message: "Identificador invalido" });

    try {
        const resultDelete = await Link.findByIdAndDelete(id)
    
        if(!resultDelete) {
            return res.status(404).json({ message: "Recurso no encontrado" });
        };
    
        res.status(200).json({message: "Recurso borrado correctamente"});
    
    } catch(error) {
        return handleWriteError(error, res);
    }
}




export { createLinks, createTag, updateLink, addComment, addVote, deleteLink };